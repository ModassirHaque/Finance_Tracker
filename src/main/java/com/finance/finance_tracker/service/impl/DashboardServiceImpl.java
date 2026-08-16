package com.finance.finance_tracker.service.impl;

import com.finance.finance_tracker.dto.DashboardResponse;
import com.finance.finance_tracker.dto.TransactionResponse;
import com.finance.finance_tracker.entity.Transaction;
import com.finance.finance_tracker.entity.User;
import com.finance.finance_tracker.exception.ResourceNotFoundException.ResourceNotFoundException;
import com.finance.finance_tracker.repository.BudgetRepository;
import com.finance.finance_tracker.repository.CategoryRepository;
import com.finance.finance_tracker.repository.TransactionRepository;
import com.finance.finance_tracker.repository.UserRepository;
import com.finance.finance_tracker.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final BudgetRepository budgetRepository;
    private final UserRepository userRepository;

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
     * Entity -> DTO
     */
    private TransactionResponse mapToResponse(Transaction transaction) {

        return new TransactionResponse(
                transaction.getId(),
                transaction.getTitle(),
                transaction.getAmount(),
                transaction.getType(),
                transaction.getTransactionDate(),
                transaction.getDescription(),
                transaction.getPaymentMethod(),
                transaction.getCategory().getName()
        );
    }

    @Override
    public DashboardResponse getDashboard() {

        User user = getCurrentUser();

        BigDecimal totalIncome =
                transactionRepository.getTotalIncome(user);

        BigDecimal totalExpense =
                transactionRepository.getTotalExpense(user);

        BigDecimal currentBalance =
                totalIncome.subtract(totalExpense);

        Long totalTransactions =
                transactionRepository.countByUser(user);

        Long totalCategories =
                categoryRepository.countByUser(user);

        Long totalBudgets =
                budgetRepository.countByUser(user);

        List<TransactionResponse> recentTransactions =
                transactionRepository
                        .findTop5ByUserOrderByTransactionDateDesc(user)
                        .stream()
                        .map(this::mapToResponse)
                        .toList();

        return DashboardResponse.builder()
                .totalIncome(totalIncome)
                .totalExpense(totalExpense)
                .currentBalance(currentBalance)
                .totalTransactions(totalTransactions)
                .totalCategories(totalCategories)
                .totalBudgets(totalBudgets)
                .recentTransactions(recentTransactions)
                .build();
    }
}