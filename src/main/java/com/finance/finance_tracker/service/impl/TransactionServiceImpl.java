package com.finance.finance_tracker.service.impl;

import com.finance.finance_tracker.dto.TransactionRequest;
import com.finance.finance_tracker.dto.TransactionResponse;
import com.finance.finance_tracker.entity.Category;
import com.finance.finance_tracker.entity.Transaction;
import com.finance.finance_tracker.entity.User;
import com.finance.finance_tracker.exception.ResourceNotFoundException.ResourceNotFoundException;
import com.finance.finance_tracker.repository.CategoryRepository;
import com.finance.finance_tracker.repository.TransactionRepository;
import com.finance.finance_tracker.repository.UserRepository;
import com.finance.finance_tracker.service.TransactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;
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
     * Convert Entity -> DTO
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
                transaction.getCategory() != null ? transaction.getCategory().getName() : "General"
        );
    }

    /**
     * Create Transaction
     */
    @Override
    public TransactionResponse create(TransactionRequest request) {

        User user = getCurrentUser();

        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findByIdAndUser(request.getCategoryId(), user).orElse(null);
            if (category == null) {
                category = categoryRepository.findById(request.getCategoryId()).orElse(null);
            }
        }
        if (category == null) {
            List<Category> userCats = categoryRepository.findByUser(user);
            if (!userCats.isEmpty()) {
                category = userCats.get(0);
            } else {
                Category defaultCat = Category.builder()
                        .name("General")
                        .type(request.getType() == com.finance.finance_tracker.enums.TransactionType.INCOME ? com.finance.finance_tracker.enums.CategoryType.INCOME : com.finance.finance_tracker.enums.CategoryType.EXPENSE)
                        .icon("bi-tags")
                        .color("#4F46E5")
                        .user(user)
                        .createdAt(LocalDateTime.now())
                        .updatedAt(LocalDateTime.now())
                        .build();
                category = categoryRepository.save(defaultCat);
            }
        }

        com.finance.finance_tracker.enums.PaymentMethod pm = request.getPaymentMethod();
        if (pm == null) {
            pm = com.finance.finance_tracker.enums.PaymentMethod.CREDIT_CARD;
        }

        Transaction transaction = Transaction.builder()
                .title(request.getTitle())
                .amount(request.getAmount() != null ? request.getAmount().abs() : java.math.BigDecimal.ZERO)
                .type(request.getType())
                .transactionDate(request.getTransactionDate() != null ? request.getTransactionDate() : LocalDate.now())
                .description(request.getDescription())
                .paymentMethod(pm)
                .category(category)
                .user(user)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        Transaction savedTransaction = transactionRepository.save(transaction);

        return mapToResponse(savedTransaction);
    }

    /**
     * Get All Transactions
     */
    @Override
    public List<TransactionResponse> getAll() {

        User user = getCurrentUser();

        return transactionRepository.findByUser(user)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Get Transaction By Id
     */
    @Override
    public TransactionResponse getById(Long id) {

        User user = getCurrentUser();

        Transaction transaction = transactionRepository
                .findByIdAndUser(id, user)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Transaction not found"));

        return mapToResponse(transaction);
    }

    /**
     * Update Transaction
     */
    @Override
    public TransactionResponse update(Long id, TransactionRequest request) {

        User user = getCurrentUser();

        Transaction transaction = transactionRepository
                .findByIdAndUser(id, user)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Transaction not found"));

        Category category = categoryRepository
                .findByIdAndUser(request.getCategoryId(), user)
                .orElseGet(() -> {
                    if (request.getCategoryId() != null) {
                        var found = categoryRepository.findById(request.getCategoryId());
                        if (found.isPresent()) return found.get();
                    }
                    List<Category> userCats = categoryRepository.findByUser(user);
                    if (!userCats.isEmpty()) return userCats.get(0);
                    return transaction.getCategory();
                });

        com.finance.finance_tracker.enums.PaymentMethod pm = request.getPaymentMethod();
        if (pm == null) {
            pm = transaction.getPaymentMethod() != null ? transaction.getPaymentMethod() : com.finance.finance_tracker.enums.PaymentMethod.CREDIT_CARD;
        }

        transaction.setTitle(request.getTitle());
        transaction.setAmount(request.getAmount() != null ? request.getAmount().abs() : transaction.getAmount());
        transaction.setType(request.getType());
        transaction.setTransactionDate(request.getTransactionDate() != null ? request.getTransactionDate() : transaction.getTransactionDate());
        transaction.setDescription(request.getDescription());
        transaction.setPaymentMethod(pm);
        transaction.setCategory(category);
        transaction.setUpdatedAt(LocalDateTime.now());

        Transaction updatedTransaction = transactionRepository.save(transaction);

        return mapToResponse(updatedTransaction);
    }

    /**
     * Delete Transaction
     */
    @Override
    public void delete(Long id) {

        User user = getCurrentUser();

        Transaction transaction = transactionRepository
                .findByIdAndUser(id, user)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Transaction not found"));

        transactionRepository.delete(transaction);
    }

    /**
     * Get Transactions By Category
     */
    @Override
    public List<TransactionResponse> getByCategory(Long categoryId) {

        User user = getCurrentUser();

        return transactionRepository
                .findByUserAndCategoryId(user, categoryId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Get Transactions Between Dates
     */
    @Override
    public List<TransactionResponse> getByDateRange(LocalDate startDate,
                                                    LocalDate endDate) {

        User user = getCurrentUser();

        return transactionRepository
                .findByUserAndTransactionDateBetween(
                        user,
                        startDate,
                        endDate)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }
}