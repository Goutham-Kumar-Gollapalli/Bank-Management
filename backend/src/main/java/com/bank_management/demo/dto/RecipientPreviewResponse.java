package com.bank_management.demo.dto;

import com.bank_management.demo.entity.AccountType;

public record RecipientPreviewResponse(
        String name,
        String maskedPhone,
        String maskedAccountNumber,
        AccountType accountType
) {
}
