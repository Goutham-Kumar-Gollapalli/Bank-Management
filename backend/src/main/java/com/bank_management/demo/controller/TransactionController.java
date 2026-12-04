package com.bank_management.demo.controller;

import com.bank_management.demo.dto.AccountLookupResponse;
import com.bank_management.demo.dto.RecipientPreviewResponse;
import com.bank_management.demo.dto.TransactionResponse;
import com.bank_management.demo.dto.TransferRequest;
import com.bank_management.demo.security.CustomerPrincipal;
import com.bank_management.demo.service.TransactionService;
import jakarta.validation.Valid;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/transaction")
public class TransactionController {
    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping("/accounts")
    public List<AccountLookupResponse> findAccounts(@RequestParam String phone) {
        return transactionService.findActiveAccountsByPhone(phone);
    }

    @GetMapping
    public List<TransactionResponse> findAll(@AuthenticationPrincipal UserDetails user) {
        boolean isStaff = user.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch("ROLE_STAFF"::equals);
        if (isStaff) {
            return transactionService.findAll();
        }
        CustomerPrincipal customer = (CustomerPrincipal) user;
        return transactionService.findForCustomer(customer.getCustomerId());
    }

    @GetMapping("/recipient-preview")
    public RecipientPreviewResponse previewRecipient(@RequestParam String phone) {
        return transactionService.findRecipient(phone);
    }

    @PostMapping("/transfer")
    public TransactionResponse transfer(
            @AuthenticationPrincipal CustomerPrincipal customer,
            @Valid @RequestBody TransferRequest request
    ) {
        return transactionService.transfer(customer.getCustomerId(), request);
    }
}
