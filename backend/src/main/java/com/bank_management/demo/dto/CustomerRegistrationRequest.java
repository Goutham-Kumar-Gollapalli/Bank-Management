package com.bank_management.demo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CustomerRegistrationRequest(
        @NotBlank @Size(max = 120) String name,
        @Min(0) @Max(130) int age,
        @NotBlank @Pattern(regexp = "[+0-9(). -]{7,24}") String phone,
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 250) String address,
        @NotBlank @Size(min = 12, max = 72) String password
) {
}
