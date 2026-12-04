package com.bank_management.demo.service;

import com.bank_management.demo.Repository.AccountRepository;
import com.bank_management.demo.Repository.CustomerRepository;
import com.bank_management.demo.Repository.TransactionRepository;
import com.bank_management.demo.dto.AccountRequest;
import com.bank_management.demo.dto.AccountResponse;
import com.bank_management.demo.entity.Account;
import com.bank_management.demo.entity.Customer;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.List;

@Service
@Transactional
public class AccountService {
    private final AccountRepository accountRepository;
    private final CustomerRepository customerRepository;
    private final TransactionRepository transactionRepository;

    public AccountService(
            AccountRepository accountRepository,
            CustomerRepository customerRepository,
            TransactionRepository transactionRepository
    ) {
        this.accountRepository = accountRepository;
        this.customerRepository = customerRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> findAll() {
        return accountRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse findById(int id) {
        return toResponse(getAccount(id));
    }

    public AccountResponse create(AccountRequest request) {
        if (accountRepository.existsByCustomer_Id(request.customerId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Each customer can have only one bank account");
        }
        Account account = new Account();
        account.setCreatedDate(LocalDateTime.now());
        applyChanges(account, request);
        return toResponse(accountRepository.save(account));
    }

    public AccountResponse update(int id, AccountRequest request) {
        Account account = getAccountForUpdate(id);
        if (!account.getCustomer().getId().equals(request.customerId())) {
            if (transactionRepository.existsBySenderAccount_IdOrRecipientAccount_Id(id, id)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Account ownership cannot change after transactions have been made"
                );
            }
            if (accountRepository.existsByCustomer_IdAndIdNot(request.customerId(), id)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Each customer can have only one bank account"
                );
            }
        }
        BigDecimal currentBalance = account.getBalance() == null ? BigDecimal.ZERO : account.getBalance();
        if (request.balance().compareTo(currentBalance) != 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Account balances can only be changed through a transaction"
            );
        }
        applyChanges(account, request, false);
        return toResponse(accountRepository.save(account));
    }

    public void delete(int id) {
        Account account = getAccount(id);
        if (transactionRepository.existsBySenderAccount_IdOrRecipientAccount_Id(id, id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Accounts with transaction history cannot be deleted"
            );
        }
        accountRepository.delete(account);
    }

    private Account getAccount(int id) {
        return accountRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    }

    private Account getAccountForUpdate(int id) {
        return accountRepository.findAllByIdsForUpdate(List.of(id)).stream()
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    }

    private void applyChanges(Account account, AccountRequest request) {
        applyChanges(account, request, true);
    }

    private void applyChanges(Account account, AccountRequest request, boolean updateBalance) {
        Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));
        account.setAccountNumber(request.accountNumber().trim());
        account.setAccountType(request.accountType());
        if (updateBalance) {
            account.setBalance(request.balance());
        }
        account.setStatus(request.status());
        account.setCustomer(customer);
    }

    private AccountResponse toResponse(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getAccountNumber(),
                account.getAccountType(),
                account.getBalance(),
                account.getStatus(),
                account.getCreatedDate(),
                account.getCustomer().getId(),
                account.getCustomer().getName()
        );
    }
}
