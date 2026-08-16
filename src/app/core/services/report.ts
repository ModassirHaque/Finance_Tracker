import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ReportSummary {
  totalIncome: number;
  totalExpense: number;
  currentBalance: number;
  totalTransactions: number;
  totalCategories: number;
  totalBudgets: number;
}

export interface MonthlyReport {
  year: number;
  month: number;
  income: number;
  expense: number;
  savings: number;
}

export interface YearlyReport {
  year: number;
  totalIncome: number;
  totalExpense: number;
  savings: number;
}

export interface CategoryReport {
  categoryName: string;
  totalAmount: number;
}

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/reports`;

  getSummary(): Observable<ReportSummary> {
    return this.http.get<ReportSummary>(`${this.apiUrl}/summary`);
  }

  getMonthlyReport(year: number, month: number): Observable<MonthlyReport> {
    return this.http.get<MonthlyReport>(`${this.apiUrl}/monthly?year=${year}&month=${month}`);
  }

  getYearlyReport(year: number): Observable<YearlyReport> {
    return this.http.get<YearlyReport>(`${this.apiUrl}/yearly?year=${year}`);
  }

  getCategoryReport(): Observable<CategoryReport[]> {
    return this.http.get<CategoryReport[]>(`${this.apiUrl}/category`);
  }
}
