package com.finance.finance_tracker.repository;

import com.finance.finance_tracker.entity.Category;
import com.finance.finance_tracker.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    /**
     * Get all categories of a user
     */
    List<Category> findByUser(User user);

    /**
     * Get category by id and user
     */
    Optional<Category> findByIdAndUser(Long id, User user);

    /**
     * Count total categories of a user
     */
    long countByUser(User user);
}