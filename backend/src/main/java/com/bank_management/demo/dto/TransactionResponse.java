package com.bank_management.demo.dto;

import com.bank_management.demo.entity.TransactionStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(
        Long id,
        String reference,
        String senderName,
        String senderPhone,
        String senderAccountNumber,
        String recipientName,
        String recipientPhone,
        String recipientAccountNumber,
        BigDecimal amount,
        String note,
        TransactionStatus status,
        LocalDateTime createdAt,
        String direction
) {
}
