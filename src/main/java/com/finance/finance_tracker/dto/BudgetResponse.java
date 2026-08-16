package com.finance.finance_tracker.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BudgetResponse {

    private Long id;

    private String name;

    private BigDecimal amount;

    private BigDecimal spent;

    private BigDecimal remaining;

    private Double percentage;

    private String category;

    private LocalDate startDate;

    private LocalDate endDate;
}