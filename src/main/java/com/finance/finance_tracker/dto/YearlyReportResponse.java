package com.finance.finance_tracker.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class YearlyReportResponse {

    private Integer year;

    private BigDecimal totalIncome;

    private BigDecimal totalExpense;

    private BigDecimal savings;
}