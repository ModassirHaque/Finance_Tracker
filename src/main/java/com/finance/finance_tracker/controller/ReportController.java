package com.finance.finance_tracker.controller;

import com.finance.finance_tracker.dto.CategoryReportResponse;
import com.finance.finance_tracker.dto.MonthlyReportResponse;
import com.finance.finance_tracker.dto.ReportSummaryResponse;
import com.finance.finance_tracker.dto.YearlyReportResponse;
import com.finance.finance_tracker.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "Financial Reports APIs")
public class ReportController {

    private final ReportService reportService;

    @Operation(summary = "Dashboard Summary")
    @GetMapping("/summary")
    public ReportSummaryResponse getSummary() {
        return reportService.getSummary();
    }

    @Operation(summary = "Monthly Report")
    @GetMapping("/monthly")
    public MonthlyReportResponse getMonthlyReport(
            @RequestParam int year,
            @RequestParam int month) {

        return reportService.getMonthlyReport(year, month);
    }

    @Operation(summary = "Yearly Report")
    @GetMapping("/yearly")
    public YearlyReportResponse getYearlyReport(
            @RequestParam int year) {

        return reportService.getYearlyReport(year);
    }

    @Operation(summary = "Category Wise Expense Report")
    @GetMapping("/category")
    public List<CategoryReportResponse> getCategoryReport() {

        return reportService.getCategoryReport();
    }
}