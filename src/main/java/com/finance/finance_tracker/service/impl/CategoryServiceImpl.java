package com.finance.finance_tracker.service.impl;

import com.finance.finance_tracker.dto.CategoryRequest;
import com.finance.finance_tracker.dto.CategoryResponse;
import com.finance.finance_tracker.entity.Category;
import com.finance.finance_tracker.entity.User;
import com.finance.finance_tracker.exception.BadRequestException.BadRequestException;
import com.finance.finance_tracker.exception.ResourceNotFoundException.ResourceNotFoundException;
import com.finance.finance_tracker.repository.CategoryRepository;
import com.finance.finance_tracker.repository.UserRepository;
import com.finance.finance_tracker.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;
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
    private CategoryResponse mapToResponse(Category category) {

        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getType(),
                category.getIcon(),
                category.getColor()
        );
    }

    /**
     * Create Category
     */
    @Override
    public CategoryResponse createCategory(CategoryRequest request) {

        User user = getCurrentUser();

        Category category = Category.builder()
                .name(request.getName())
                .type(request.getType())
                .icon(request.getIcon())
                .color(request.getColor())
                .user(user)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        Category savedCategory = categoryRepository.save(category);

        return mapToResponse(savedCategory);
    }

    /**
     * Get All Categories
     */
    @Override
    public List<CategoryResponse> getAllCategories() {

        User user = getCurrentUser();

        List<Category> categories = categoryRepository.findByUser(user);
        if (categories.isEmpty()) {
            List<Category> defaults = List.of(
                Category.builder().name("Food & Dining").type(com.finance.finance_tracker.enums.CategoryType.EXPENSE).icon("bi-cup-hot").color("#4F46E5").user(user).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build(),
                Category.builder().name("Salary").type(com.finance.finance_tracker.enums.CategoryType.INCOME).icon("bi-briefcase").color("#10B981").user(user).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build(),
                Category.builder().name("Shopping").type(com.finance.finance_tracker.enums.CategoryType.EXPENSE).icon("bi-bag").color("#0EA5E9").user(user).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build(),
                Category.builder().name("Bills & Utilities").type(com.finance.finance_tracker.enums.CategoryType.EXPENSE).icon("bi-lightning").color("#F59E0B").user(user).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build(),
                Category.builder().name("Transport").type(com.finance.finance_tracker.enums.CategoryType.EXPENSE).icon("bi-car-front").color("#8B5CF6").user(user).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build(),
                Category.builder().name("Entertainment").type(com.finance.finance_tracker.enums.CategoryType.EXPENSE).icon("bi-film").color("#EC4899").user(user).createdAt(LocalDateTime.now()).updatedAt(LocalDateTime.now()).build()
            );
            categories = categoryRepository.saveAll(defaults);
        }

        return categories
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Get Category By Id
     */
    @Override
    public CategoryResponse getCategoryById(Long id) {

        User user = getCurrentUser();

        Category category = categoryRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        if (!category.getUser().getId().equals(user.getId())) {
            throw new BadRequestException("Unauthorized access");
        }

        return mapToResponse(category);
    }

    /**
     * Update Category
     */
    @Override
    public CategoryResponse updateCategory(Long id,
                                           CategoryRequest request) {

        User user = getCurrentUser();

        Category category = categoryRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        if (!category.getUser().getId().equals(user.getId())) {
            throw new BadRequestException("Unauthorized access");
        }

        category.setName(request.getName());
        category.setType(request.getType());
        category.setIcon(request.getIcon());
        category.setColor(request.getColor());
        category.setUpdatedAt(LocalDateTime.now());

        Category updatedCategory = categoryRepository.save(category);

        return mapToResponse(updatedCategory);
    }

    /**
     * Delete Category
     */
    @Override
    public void deleteCategory(Long id) {

        User user = getCurrentUser();

        Category category = categoryRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category not found"));

        if (!category.getUser().getId().equals(user.getId())) {
            throw new BadRequestException("Unauthorized access");
        }

        categoryRepository.delete(category);
    }
}