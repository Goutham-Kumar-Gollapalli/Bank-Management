package com.bank_management.demo.service;

import com.bank_management.demo.Repository.AccountRepository;
import com.bank_management.demo.Repository.CustomerRepository;
import com.bank_management.demo.dto.CustomerRegistrationRequest;
import com.bank_management.demo.dto.SessionUserResponse;
import com.bank_management.demo.entity.Account;
import com.bank_management.demo.entity.AccountStatus;
import com.bank_management.demo.entity.AccountType;
import com.bank_management.demo.entity.Customer;
import com.bank_management.demo.security.CustomerPrincipal;
import com.bank_management.demo.util.PhoneNumbers;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.concurrent.ThreadLocalRandom;

@Service
@Transactional
public class AuthService {
    private final CustomerRepository customerRepository;
    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            CustomerRepository customerRepository,
            AccountRepository accountRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.customerRepository = customerRepository;
        this.accountRepository = accountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public void register(CustomerRegistrationRequest request) {
        String phone = PhoneNumbers.normalize(request.phone());
        if (hasRegisteredPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That mobile number is already registered");
        }

        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (customerRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That email address is already registered");
        }
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be no longer than 72 UTF-8 bytes");
        }

        Customer customer = new Customer();
        customer.setName(request.name().trim());
        customer.setAge(request.age());
        customer.setPhone(phone);
        customer.setEmail(email);
        customer.setAddress(request.address().trim());
        customer.setPasswordHash(passwordEncoder.encode(request.password()));
        customer.setCreatedAt(LocalDateTime.now());
        customerRepository.save(customer);

        Account account = new Account();
        account.setCustomer(customer);
        account.setAccountNumber(generateAccountNumber());
        account.setAccountType(AccountType.SAVINGS);
        account.setBalance(BigDecimal.ZERO.setScale(2));
        account.setStatus(AccountStatus.ACTIVE);
        account.setCreatedDate(LocalDateTime.now());
        accountRepository.save(account);
    }

    @Transactional(readOnly = true)
    public SessionUserResponse sessionUser(UserDetails user) {
        boolean isStaff = user.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_STAFF"));
        if (isStaff) {
            return new SessionUserResponse("STAFF", null, "Staff", user.getUsername(), null, null, null, null);
        }

        if (!(user instanceof CustomerPrincipal principal)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid login session");
        }
        Customer customer = customerRepository.findById(principal.getCustomerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Customer no longer exists"));
        Account account = accountRepository.findByCustomer_Id(customer.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Customer account is unavailable"));
        return new SessionUserResponse(
                "CUSTOMER",
                customer.getId(),
                customer.getName(),
                customer.getPhone(),
                customer.getEmail(),
                maskAccountNumber(account.getAccountNumber()),
                account.getAccountType().name(),
                account.getBalance()
        );
    }

    private boolean hasRegisteredPhone(String normalizedPhone) {
        return customerRepository.findAll().stream()
                .map(Customer::getPhone)
                .filter(phone -> phone != null)
                .anyMatch(phone -> phone.replaceAll("\\D", "").equals(normalizedPhone));
    }

    private String generateAccountNumber() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder number = new StringBuilder(12);
            number.append(ThreadLocalRandom.current().nextInt(1, 10));
            for (int digit = 1; digit < 12; digit++) {
                number.append(ThreadLocalRandom.current().nextInt(10));
            }
            String candidate = number.toString();
            if (!accountRepository.existsByAccountNumber(candidate)) {
                return candidate;
            }
        }
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Could not allocate an account number; try again");
    }

    private String maskAccountNumber(String accountNumber) {
        return "•••• " + accountNumber.substring(Math.max(0, accountNumber.length() - 4));
    }
}
