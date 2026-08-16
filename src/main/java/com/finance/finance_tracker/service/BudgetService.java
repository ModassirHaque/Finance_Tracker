package com.finance.finance_tracker.service;

import com.finance.finance_tracker.dto.BudgetRequest;
import com.finance.finance_tracker.dto.BudgetResponse;

import java.util.List;

public interface BudgetService {

    BudgetResponse create(BudgetRequest request);

    List<BudgetResponse> getAll();

    BudgetResponse getById(Long id);

    BudgetResponse update(Long id, BudgetRequest request);

    void delete(Long id);
}