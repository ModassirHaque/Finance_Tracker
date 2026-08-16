package com.finance.finance_tracker.controller;

import com.finance.finance_tracker.dto.BudgetRequest;
import com.finance.finance_tracker.dto.BudgetResponse;
import com.finance.finance_tracker.service.BudgetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/budgets")
@RequiredArgsConstructor
@Tag(name = "Budget", description = "Budget Management APIs")
public class BudgetController {

    private final BudgetService budgetService;

    @Operation(summary = "Create Budget")
    @PostMapping
    public BudgetResponse create(@Valid @RequestBody BudgetRequest request) {
        return budgetService.create(request);
    }

    @Operation(summary = "Get All Budgets")
    @GetMapping
    public List<BudgetResponse> getAll() {
        return budgetService.getAll();
    }

    @Operation(summary = "Get Budget By Id")
    @GetMapping("/{id}")
    public BudgetResponse getById(@PathVariable Long id) {
        return budgetService.getById(id);
    }

    @Operation(summary = "Update Budget")
    @PutMapping("/{id}")
    public BudgetResponse update(
            @PathVariable Long id,
            @Valid @RequestBody BudgetRequest request) {

        return budgetService.update(id, request);
    }

    @Operation(summary = "Delete Budget")
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        budgetService.delete(id);
    }
}