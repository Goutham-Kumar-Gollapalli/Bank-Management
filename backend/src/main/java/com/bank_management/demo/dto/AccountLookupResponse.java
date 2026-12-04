package com.bank_management.demo.dto;

import com.bank_management.demo.entity.AccountType;

public record AccountLookupResponse(
        int accountId,
        String maskedAccountNumber,
        AccountType accountType,
        String customerName
) {
}
