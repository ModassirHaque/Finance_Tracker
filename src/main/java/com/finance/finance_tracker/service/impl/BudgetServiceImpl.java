package com.finance.finance_tracker.service.impl;

import com.finance.finance_tracker.dto.BudgetRequest;
import com.finance.finance_tracker.dto.BudgetResponse;
import com.finance.finance_tracker.entity.Budget;
import com.finance.finance_tracker.entity.Category;
import com.finance.finance_tracker.entity.User;
import com.finance.finance_tracker.exception.ResourceNotFoundException.ResourceNotFoundException;
import com.finance.finance_tracker.repository.BudgetRepository;
import com.finance.finance_tracker.repository.CategoryRepository;
import com.finance.finance_tracker.repository.TransactionRepository;
import com.finance.finance_tracker.repository.UserRepository;
import com.finance.finance_tracker.service.BudgetService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BudgetServiceImpl implements BudgetService {

    private final BudgetRepository budgetRepository;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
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
     * Convert Entity -> DTO
     */
    private BudgetResponse mapToResponse(Budget budget) {

        BigDecimal spent = transactionRepository.getTotalExpenseBetweenDates(
                budget.getUser(),
                budget.getStartDate(),
                budget.getEndDate());

        if (spent == null) {
            spent = BigDecimal.ZERO;
        }

        BigDecimal remaining = budget.getAmount().subtract(spent);

        double percentage = 0;

        if (budget.getAmount().compareTo(BigDecimal.ZERO) > 0) {
            percentage = spent
                    .multiply(BigDecimal.valueOf(100))
                    .divide(budget.getAmount(), 2, java.math.RoundingMode.HALF_UP)
                    .doubleValue();
        }

        return BudgetResponse.builder()
                .id(budget.getId())
                .name(budget.getName())
                .amount(budget.getAmount())
                .spent(spent)
                .remaining(remaining)
                .percentage(percentage)
                .category(budget.getCategory().getName())
                .startDate(budget.getStartDate())
                .endDate(budget.getEndDate())
                .build();
    }

    /**
     * Create Budget
     */
    @Override
    public BudgetResponse create(BudgetRequest request) {

        User user = getCurrentUser();

        Category category = categoryRepository
                .findByIdAndUser(request.getCategoryId(), user)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        Budget budget = Budget.builder()
                .name(request.getName())
                .amount(request.getAmount())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .category(category)
                .user(user)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        Budget savedBudget = budgetRepository.save(budget);

        return mapToResponse(savedBudget);
    }

    /**
     * Get All Budgets
     */
    @Override
    public List<BudgetResponse> getAll() {

        User user = getCurrentUser();

        return budgetRepository.findByUser(user)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Get Budget By Id
     */
    @Override
    public BudgetResponse getById(Long id) {

        User user = getCurrentUser();

        Budget budget = budgetRepository
                .findByIdAndUser(id, user)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Budget not found"));

        return mapToResponse(budget);
    }

    /**
     * Update Budget
     */
    @Override
    public BudgetResponse update(Long id, BudgetRequest request) {

        User user = getCurrentUser();

        Budget budget = budgetRepository
                .findByIdAndUser(id, user)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Budget not found"));

        Category category = categoryRepository
                .findByIdAndUser(request.getCategoryId(), user)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        budget.setName(request.getName());
        budget.setAmount(request.getAmount());
        budget.setStartDate(request.getStartDate());
        budget.setEndDate(request.getEndDate());
        budget.setCategory(category);
        budget.setUpdatedAt(LocalDateTime.now());

        Budget updatedBudget = budgetRepository.save(budget);

        return mapToResponse(updatedBudget);
    }

    /**
     * Delete Budget
     */
    @Override
    public void delete(Long id) {

        User user = getCurrentUser();

        Budget budget = budgetRepository
                .findByIdAndUser(id, user)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Budget not found"));

        budgetRepository.delete(budget);
    }

}