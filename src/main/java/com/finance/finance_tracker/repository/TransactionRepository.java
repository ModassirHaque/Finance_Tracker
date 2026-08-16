package com.finance.finance_tracker.repository;

import com.finance.finance_tracker.entity.Transaction;
import com.finance.finance_tracker.entity.User;
import com.finance.finance_tracker.enums.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    /**
     * Get all transactions of a user
     */
    List<Transaction> findByUser(User user);

    /**
     * Get transaction by id and user
     */
    Optional<Transaction> findByIdAndUser(Long id, User user);

    /**
     * Get latest 5 transactions of a user
     */
    List<Transaction> findTop5ByUserOrderByTransactionDateDesc(User user);

    /**
     * Count total transactions of a user
     */
    long countByUser(User user);

    /**
     * Get transactions by category
     */
    List<Transaction> findByUserAndCategoryId(User user, Long categoryId);

    /**
     * Get transactions between dates
     */
    List<Transaction> findByUserAndTransactionDateBetween(
            User user,
            LocalDate startDate,
            LocalDate endDate
    );

    /**
     * Get transactions by type
     */
    List<Transaction> findByUserAndType(
            User user,
            TransactionType type
    );

    /**
     * Calculate total expense between dates
     */
    @Query("""
            SELECT COALESCE(SUM(t.amount), 0)
            FROM Transaction t
            WHERE t.user = :user
            AND t.type = com.finance.finance_tracker.enums.TransactionType.EXPENSE
            AND t.transactionDate BETWEEN :startDate AND :endDate
            """)
    BigDecimal getTotalExpenseBetweenDates(
            @Param("user") User user,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    /**
     * Calculate total income between dates
     */
    @Query("""
            SELECT COALESCE(SUM(t.amount), 0)
            FROM Transaction t
            WHERE t.user = :user
            AND t.type = com.finance.finance_tracker.enums.TransactionType.INCOME
            AND t.transactionDate BETWEEN :startDate AND :endDate
            """)
    BigDecimal getTotalIncomeBetweenDates(
            @Param("user") User user,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    /**
     * Calculate total expense
     */
    @Query("""
            SELECT COALESCE(SUM(t.amount), 0)
            FROM Transaction t
            WHERE t.user = :user
            AND t.type = com.finance.finance_tracker.enums.TransactionType.EXPENSE
            """)
    BigDecimal getTotalExpense(
            @Param("user") User user
    );

    /**
     * Calculate total income
     */
    @Query("""
            SELECT COALESCE(SUM(t.amount), 0)
            FROM Transaction t
            WHERE t.user = :user
            AND t.type = com.finance.finance_tracker.enums.TransactionType.INCOME
            """)
    BigDecimal getTotalIncome(
            @Param("user") User user
    );
    /**
     * Monthly Expense
     */
    @Query("""
        SELECT COALESCE(SUM(t.amount), 0)
        FROM Transaction t
        WHERE t.user = :user
        AND t.type = com.finance.finance_tracker.enums.TransactionType.EXPENSE
        AND YEAR(t.transactionDate) = :year
        AND MONTH(t.transactionDate) = :month
        """)
    BigDecimal getMonthlyExpense(
            @Param("user") User user,
            @Param("year") int year,
            @Param("month") int month
    );

    /**
     * Monthly Income
     */
    @Query("""
        SELECT COALESCE(SUM(t.amount), 0)
        FROM Transaction t
        WHERE t.user = :user
        AND t.type = com.finance.finance_tracker.enums.TransactionType.INCOME
        AND YEAR(t.transactionDate) = :year
        AND MONTH(t.transactionDate) = :month
        """)
    BigDecimal getMonthlyIncome(
            @Param("user") User user,
            @Param("year") int year,
            @Param("month") int month
    );

    /**
     * Yearly Expense
     */
    @Query("""
        SELECT COALESCE(SUM(t.amount), 0)
        FROM Transaction t
        WHERE t.user = :user
        AND t.type = com.finance.finance_tracker.enums.TransactionType.EXPENSE
        AND YEAR(t.transactionDate) = :year
        """)
    BigDecimal getYearlyExpense(
            @Param("user") User user,
            @Param("year") int year
    );

    /**
     * Yearly Income
     */
    @Query("""
        SELECT COALESCE(SUM(t.amount), 0)
        FROM Transaction t
        WHERE t.user = :user
        AND t.type = com.finance.finance_tracker.enums.TransactionType.INCOME
        AND YEAR(t.transactionDate) = :year
        """)
    BigDecimal getYearlyIncome(
            @Param("user") User user,
            @Param("year") int year
    );

    /**
     * Category-wise Expense
     */
    @Query("""
        SELECT c.name, COALESCE(SUM(t.amount), 0)
        FROM Transaction t
        JOIN t.category c
        WHERE t.user = :user
        AND t.type = com.finance.finance_tracker.enums.TransactionType.EXPENSE
        GROUP BY c.name
        ORDER BY SUM(t.amount) DESC
        """)
    List<Object[]> getCategoryWiseExpense(
            @Param("user") User user
    );
}

