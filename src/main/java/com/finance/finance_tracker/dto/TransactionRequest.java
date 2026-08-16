package com.finance.finance_tracker.dto;

import com.finance.finance_tracker.enums.PaymentMethod;
import com.finance.finance_tracker.enums.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class TransactionRequest {

    @NotBlank
    private String title;

    @NotNull
    private BigDecimal amount;

    @NotNull
    private TransactionType type;

    @NotNull
    private LocalDate transactionDate;

    private String description;

    private PaymentMethod paymentMethod;

    private Long categoryId;
}