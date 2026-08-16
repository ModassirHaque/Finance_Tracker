package com.finance.finance_tracker.repository;

import com.finance.finance_tracker.entity.Budget;
import com.finance.finance_tracker.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    /**
     * Get all budgets of a user
     */
    List<Budget> findByUser(User user);

    /**
     * Get budget by id and user
     */
    Optional<Budget> findByIdAndUser(Long id, User user);

    /**
     * Count total budgets of a user
     */
    long countByUser(User user);
}