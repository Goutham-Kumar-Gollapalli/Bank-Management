package com.bank_management.demo.util;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class PhoneNumbers {
    private PhoneNumbers() {
    }

    public static String normalize(String phone) {
        if (phone == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A mobile number is required");
        }
        String normalized = phone.replaceAll("\\D", "");
        if (normalized.length() < 7 || normalized.length() > 15) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid mobile number");
        }
        return normalized;
    }
}
