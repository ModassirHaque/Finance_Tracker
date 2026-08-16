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
public class MonthlyReportResponse {

    private Integer year;

    private Integer month;

    private BigDecimal income;

    private BigDecimal expense;

    private BigDecimal savings;
}