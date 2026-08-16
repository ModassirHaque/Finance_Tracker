package com.finance.finance_tracker.controller;

import com.finance.finance_tracker.dto.TransactionRequest;
import com.finance.finance_tracker.dto.TransactionResponse;
import com.finance.finance_tracker.service.TransactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
@Tag(name = "Transaction", description = "Transaction Management APIs")
public class TransactionController {

    private final TransactionService transactionService;

    @Operation(summary = "Create Transaction")
    @PostMapping
    public TransactionResponse create(
            @Valid @RequestBody TransactionRequest request) {

        return transactionService.create(request);
    }

    @Operation(summary = "Get All Transactions")
    @GetMapping
    public List<TransactionResponse> getAll() {

        return transactionService.getAll();
    }

    @Operation(summary = "Get Transaction By Id")
    @GetMapping("/{id}")
    public TransactionResponse getById(
            @PathVariable Long id) {

        return transactionService.getById(id);
    }

    @Operation(summary = "Update Transaction")
    @PutMapping("/{id}")
    public TransactionResponse update(
            @PathVariable Long id,
            @Valid @RequestBody TransactionRequest request) {

        return transactionService.update(id, request);
    }

    @Operation(summary = "Delete Transaction")
    @DeleteMapping("/{id}")
    public void delete(
            @PathVariable Long id) {

        transactionService.delete(id);
    }

    @Operation(summary = "Filter Transactions By Category")
    @GetMapping("/category/{categoryId}")
    public List<TransactionResponse> getByCategory(
            @PathVariable Long categoryId) {

        return transactionService.getByCategory(categoryId);
    }

    @Operation(summary = "Filter Transactions By Date Range")
    @GetMapping("/date-range")
    public List<TransactionResponse> getByDateRange(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate) {

        return transactionService.getByDateRange(startDate, endDate);
    }
}