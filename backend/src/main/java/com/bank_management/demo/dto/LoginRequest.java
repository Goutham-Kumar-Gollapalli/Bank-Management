package com.bank_management.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank String phone,
        @NotBlank @Size(max = 72) String password
) {
}
