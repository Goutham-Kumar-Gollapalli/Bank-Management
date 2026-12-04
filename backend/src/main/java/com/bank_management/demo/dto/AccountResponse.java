package com.bank_management.demo.dto;

import com.bank_management.demo.entity.AccountStatus;
import com.bank_management.demo.entity.AccountType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AccountResponse(
        int id,
        String accountNumber,
        AccountType accountType,
        BigDecimal balance,
        AccountStatus status,
        LocalDateTime createdDate,
        Long customerId,
        String customerName
) {
}
