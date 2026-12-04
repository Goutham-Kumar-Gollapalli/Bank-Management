package com.bank_management.demo.service;

import com.bank_management.demo.Repository.AccountRepository;
import com.bank_management.demo.Repository.CustomerRepository;
import com.bank_management.demo.Repository.TransactionRepository;
import com.bank_management.demo.dto.AccountLookupResponse;
import com.bank_management.demo.dto.RecipientPreviewResponse;
import com.bank_management.demo.dto.TransactionResponse;
import com.bank_management.demo.dto.TransferRequest;
import com.bank_management.demo.entity.Account;
import com.bank_management.demo.entity.AccountStatus;
import com.bank_management.demo.entity.Customer;
import com.bank_management.demo.entity.Transaction;
import com.bank_management.demo.entity.TransactionStatus;
import com.bank_management.demo.util.PhoneNumbers;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class TransactionService {
    private final AccountRepository accountRepository;
    private final CustomerRepository customerRepository;
    private final TransactionRepository transactionRepository;

    public TransactionService(
            AccountRepository accountRepository,
            CustomerRepository customerRepository,
            TransactionRepository transactionRepository
    ) {
        this.accountRepository = accountRepository;
        this.customerRepository = customerRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional(readOnly = true)
    public List<AccountLookupResponse> findActiveAccountsByPhone(String phone) {
        String normalizedPhone = PhoneNumbers.normalize(phone);
        Customer customer = findCustomerByPhone(normalizedPhone);
        return accountRepository.findByCustomer_IdAndStatus(customer.getId(), AccountStatus.ACTIVE)
                .stream()
                .map(account -> new AccountLookupResponse(
                        account.getId(),
                        maskAccountNumber(account.getAccountNumber()),
                        account.getAccountType(),
                        customer.getName()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public RecipientPreviewResponse findRecipient(String phone) {
        Customer customer = findCustomerByPhone(PhoneNumbers.normalize(phone));
        Account account = accountRepository.findByCustomer_IdAndStatus(customer.getId(), AccountStatus.ACTIVE)
                .stream()
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "The recipient does not have an active account"
                ));
        return new RecipientPreviewResponse(
                customer.getName(),
                maskPhone(customer.getPhone()),
                maskAccountNumber(account.getAccountNumber()),
                account.getAccountType()
        );
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> findAll() {
        return transactionRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(transaction -> toResponse(transaction, "INTERNAL"))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> findForCustomer(Long customerId) {
        return transactionRepository.findForCustomer(customerId)
                .stream()
                .map(transaction -> toResponse(
                        transaction,
                        transaction.getSenderAccount().getCustomer().getId().equals(customerId) ? "SENT" : "RECEIVED"
                ))
                .toList();
    }

    public TransactionResponse transfer(Long senderCustomerId, TransferRequest request) {
        BigDecimal amount = validateAmount(request.amount());
        String recipientPhone = PhoneNumbers.normalize(request.recipientPhone());
        Customer senderCustomer = customerRepository.findById(senderCustomerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer no longer exists"));
        Customer recipientCustomer = findCustomerByPhone(recipientPhone);
        if (senderCustomer.getId().equals(recipientCustomer.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Transfers must be sent to another customer");
        }

        Account senderAccount = accountRepository.findByCustomer_Id(senderCustomerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sender account not found"));
        Account recipientAccount = accountRepository.findByCustomer_Id(recipientCustomer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipient account not found"));
        List<Integer> accountIds = List.of(senderAccount.getId(), recipientAccount.getId())
                .stream()
                .sorted()
                .toList();
        List<Account> lockedAccounts = accountRepository.findAllByIdsForUpdate(accountIds);
        if (lockedAccounts.size() != 2) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "One or both accounts could not be found");
        }

        Account sender = lockedAccounts.stream()
                .filter(account -> account.getId() == senderAccount.getId())
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sender account not found"));
        Account recipient = lockedAccounts.stream()
                .filter(account -> account.getId() == recipientAccount.getId())
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Recipient account not found"));

        if (!sender.getCustomer().getId().equals(senderCustomerId)
                || !recipient.getCustomer().getId().equals(recipientCustomer.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Account ownership changed; please retry");
        }
        if (sender.getStatus() != AccountStatus.ACTIVE || recipient.getStatus() != AccountStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Both accounts must be active to transfer funds");
        }

        BigDecimal senderBalance = sender.getBalance() == null ? BigDecimal.ZERO : sender.getBalance();
        if (senderBalance.compareTo(amount) < 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Insufficient funds");
        }

        sender.setBalance(senderBalance.subtract(amount));
        BigDecimal recipientBalance = recipient.getBalance() == null ? BigDecimal.ZERO : recipient.getBalance();
        recipient.setBalance(recipientBalance.add(amount));
        accountRepository.saveAll(List.of(sender, recipient));

        Transaction transaction = new Transaction();
        transaction.setReference(UUID.randomUUID().toString());
        transaction.setSenderAccount(sender);
        transaction.setRecipientAccount(recipient);
        transaction.setAmount(amount);
        transaction.setNote(request.note() == null || request.note().isBlank() ? null : request.note().trim());
        transaction.setSenderName(senderCustomer.getName());
        transaction.setSenderPhone(senderCustomer.getPhone());
        transaction.setSenderAccountNumber(sender.getAccountNumber());
        transaction.setRecipientName(recipientCustomer.getName());
        transaction.setRecipientPhone(recipientCustomer.getPhone());
        transaction.setRecipientAccountNumber(recipient.getAccountNumber());
        transaction.setStatus(TransactionStatus.COMPLETED);
        transaction.setCreatedAt(LocalDateTime.now());
        return toResponse(transactionRepository.save(transaction), "SENT");
    }

    private BigDecimal validateAmount(BigDecimal requestedAmount) {
        if (requestedAmount == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Transfer amount is required");
        }
        int integerDigits = Math.max(0, requestedAmount.precision() - requestedAmount.scale());
        int fractionalDigits = Math.max(0, requestedAmount.scale());
        if (requestedAmount.signum() <= 0 || integerDigits > 16 || fractionalDigits > 2) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Transfer amount must be positive, have at most 16 integer digits, and use at most two decimal places"
            );
        }
        return requestedAmount.setScale(2);
    }

    private Customer findCustomerByPhone(String normalizedPhone) {
        return customerRepository.findByPhone(normalizedPhone)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No customer was found for that mobile number"
                ));
    }

    private String maskAccountNumber(String accountNumber) {
        String visibleDigits = accountNumber.length() <= 4
                ? accountNumber
                : accountNumber.substring(accountNumber.length() - 4);
        return "•••• " + visibleDigits;
    }

    private String maskPhone(String phone) {
        String visibleDigits = phone.length() <= 4 ? phone : phone.substring(phone.length() - 4);
        return "••••••" + visibleDigits;
    }

    private TransactionResponse toResponse(Transaction transaction, String direction) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getReference(),
                transaction.getSenderName(),
                maskPhone(transaction.getSenderPhone()),
                maskAccountNumber(transaction.getSenderAccountNumber()),
                transaction.getRecipientName(),
                maskPhone(transaction.getRecipientPhone()),
                maskAccountNumber(transaction.getRecipientAccountNumber()),
                transaction.getAmount(),
                transaction.getNote(),
                transaction.getStatus(),
                transaction.getCreatedAt(),
                direction
        );
    }
}
