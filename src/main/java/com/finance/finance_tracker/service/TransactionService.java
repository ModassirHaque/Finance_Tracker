package com.finance.finance_tracker.service;

import com.finance.finance_tracker.dto.TransactionRequest;
import com.finance.finance_tracker.dto.TransactionResponse;

import java.time.LocalDate;
import java.util.List;

public interface TransactionService {

    TransactionResponse create(TransactionRequest request);

    List<TransactionResponse> getAll();

    TransactionResponse getById(Long id);

    TransactionResponse update(Long id, TransactionRequest request);

    void delete(Long id);

    List<TransactionResponse> getByCategory(Long categoryId);

    List<TransactionResponse> getByDateRange(
            LocalDate startDate,
            LocalDate endDate
    );
}