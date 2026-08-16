package com.finance.finance_tracker.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardResponse {

    // Financial Summary
    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal currentBalance;

    // Counts
    private Long totalTransactions;
    private Long totalCategories;
    private Long totalBudgets;

    // Recent Transactions
    private List<TransactionResponse> recentTransactions;
}