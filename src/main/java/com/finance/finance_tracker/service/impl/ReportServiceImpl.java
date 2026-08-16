package com.finance.finance_tracker.service.impl;

import com.finance.finance_tracker.dto.CategoryReportResponse;
import com.finance.finance_tracker.dto.MonthlyReportResponse;
import com.finance.finance_tracker.dto.ReportSummaryResponse;
import com.finance.finance_tracker.dto.YearlyReportResponse;
import com.finance.finance_tracker.entity.User;
import com.finance.finance_tracker.exception.ResourceNotFoundException.ResourceNotFoundException;
import com.finance.finance_tracker.repository.BudgetRepository;
import com.finance.finance_tracker.repository.CategoryRepository;
import com.finance.finance_tracker.repository.TransactionRepository;
import com.finance.finance_tracker.repository.UserRepository;
import com.finance.finance_tracker.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final BudgetRepository budgetRepository;

    /**
     * Get Logged-in User
     */
    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        String email = authentication.getName();

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found"));
    }

    /**
     * Dashboard Summary
     */
    @Override
    public ReportSummaryResponse getSummary() {

        User user = getCurrentUser();

        BigDecimal income = transactionRepository.getTotalIncome(user);
        BigDecimal expense = transactionRepository.getTotalExpense(user);

        return ReportSummaryResponse.builder()
                .totalIncome(income)
                .totalExpense(expense)
                .currentBalance(income.subtract(expense))
                .totalTransactions(transactionRepository.countByUser(user))
                .totalCategories(categoryRepository.countByUser(user))
                .totalBudgets(budgetRepository.countByUser(user))
                .build();
    }

    /**
     * Monthly Report
     */
    @Override
    public MonthlyReportResponse getMonthlyReport(int year, int month) {

        User user = getCurrentUser();

        BigDecimal income =
                transactionRepository.getMonthlyIncome(user, year, month);

        BigDecimal expense =
                transactionRepository.getMonthlyExpense(user, year, month);

        return MonthlyReportResponse.builder()
                .year(year)
                .month(month)
                .income(income)
                .expense(expense)
                .savings(income.subtract(expense))
                .build();
    }

    /**
     * Yearly Report
     */
    @Override
    public YearlyReportResponse getYearlyReport(int year) {

        User user = getCurrentUser();

        BigDecimal income =
                transactionRepository.getYearlyIncome(user, year);

        BigDecimal expense =
                transactionRepository.getYearlyExpense(user, year);

        return YearlyReportResponse.builder()
                .year(year)
                .totalIncome(income)
                .totalExpense(expense)
                .savings(income.subtract(expense))
                .build();
    }

    /**
     * Category-wise Expense Report
     */
    @Override
    public List<CategoryReportResponse> getCategoryReport() {

        User user = getCurrentUser();

        List<Object[]> results =
                transactionRepository.getCategoryWiseExpense(user);

        List<CategoryReportResponse> response = new ArrayList<>();

        for (Object[] row : results) {

            response.add(
                    CategoryReportResponse.builder()
                            .categoryName((String) row[0])
                            .totalAmount((BigDecimal) row[1])
                            .build()
            );
        }

        return response;
    }
}