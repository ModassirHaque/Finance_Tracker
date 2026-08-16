package com.finance.finance_tracker.service;

import com.finance.finance_tracker.dto.CategoryReportResponse;
import com.finance.finance_tracker.dto.MonthlyReportResponse;
import com.finance.finance_tracker.dto.ReportSummaryResponse;
import com.finance.finance_tracker.dto.YearlyReportResponse;

import java.util.List;

public interface ReportService {

    ReportSummaryResponse getSummary();

    MonthlyReportResponse getMonthlyReport(int year, int month);

    YearlyReportResponse getYearlyReport(int year);

    List<CategoryReportResponse> getCategoryReport();
}