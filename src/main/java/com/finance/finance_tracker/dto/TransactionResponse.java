package com.finance.finance_tracker.dto;

import com.finance.finance_tracker.enums.PaymentMethod;
import com.finance.finance_tracker.enums.TransactionType;
import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@AllArgsConstructor
public class TransactionResponse {

    private Long id;
    private String title;
    private BigDecimal amount;
    private TransactionType type;
    private LocalDate transactionDate;
    private String description;
    private PaymentMethod paymentMethod;
    private String categoryName;
}