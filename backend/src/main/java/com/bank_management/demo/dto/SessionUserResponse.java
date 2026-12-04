package com.bank_management.demo.dto;

import java.math.BigDecimal;

public record SessionUserResponse(
        String role,
        Long customerId,
        String name,
        String phone,
        String email,
        String maskedAccountNumber,
        String accountType,
        BigDecimal balance
) {
}
