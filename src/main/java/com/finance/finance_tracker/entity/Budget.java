package com.finance.finance_tracker.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "budgets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Budget {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Budget Name
     * Example:
     * Food Budget
     * Travel Budget
     */
    @Column(nullable = false)
    private String name;

    /**
     * Maximum Budget
     */
    @Column(nullable = false)
    private BigDecimal amount;

    /**
     * Budget Start Date
     */
    @Column(nullable = false)
    private LocalDate startDate;

    /**
     * Budget End Date
     */
    @Column(nullable = false)
    private LocalDate endDate;

    /**
     * Budget Category
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    /**
     * Budget Owner
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    /**
     * Audit Fields
     */
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}