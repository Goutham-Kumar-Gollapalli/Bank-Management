package com.bank_management.demo.dto;

import com.bank_management.demo.entity.AccountStatus;
import com.bank_management.demo.entity.AccountType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record AccountRequest(
        @NotBlank String accountNumber,
        @NotNull AccountType accountType,
        @NotNull @DecimalMin("0.00") BigDecimal balance,
        @NotNull AccountStatus status,
        @NotNull Long customerId
) {
}
