import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { Navbar } from '../../shared/navbar/navbar';
import { Sidebar } from '../../shared/sidebar/sidebar';
import { ReportService } from '../../core/services/report';
import { TransactionService } from '../../core/services/transaction';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, Navbar, Sidebar],
  templateUrl: './analytics.html',
  styleUrl: './analytics.css'
})
export class Analytics implements OnInit, AfterViewInit {
  private reportService = inject(ReportService);
  private transactionService = inject(TransactionService);

  @ViewChild('monthlyTrendCanvas') monthlyTrendCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('spendingCategoryCanvas') spendingCategoryCanvas!: ElementRef<HTMLCanvasElement>;

  trendChart: Chart | null = null;
  categoryChart: Chart | null = null;

  analyticsData = {
    totalIncome: 5820.00,
    totalExpense: 3450.60,
    netSavings: 2369.40,
    savingsRate: 40.72,
    highestExpense: { amount: 320.00, title: 'Shopping', date: '12 May 2024' },
    mostExpenseCategory: { name: 'Food & Dining', percent: 30 },
    avgDailyExpense: 114.69,
    totalTransactions: 42
  };

  categoryBreakdown = [
    { name: 'Food & Dining', percentage: 30, color: '#4F46E5' },
    { name: 'Shopping', percentage: 20, color: '#0EA5E9' },
    { name: 'Transport', percentage: 15, color: '#10B981' },
    { name: 'Bills & Utilities', percentage: 15, color: '#F59E0B' },
    { name: 'Entertainment', percentage: 10, color: '#8B5CF6' },
    { name: 'Others', percentage: 10, color: '#EC4899' }
  ];

  ngOnInit(): void {
    this.loadBackendAnalytics();
  }

  ngAfterViewInit(): void {
    this.initTrendChart();
    this.initCategoryChart();
  }

  loadBackendAnalytics(): void {
    this.reportService.getSummary().subscribe({
      next: (sum) => {
        if (sum) {
          if (sum.totalIncome != null) this.analyticsData.totalIncome = Number(sum.totalIncome);
          if (sum.totalExpense != null) this.analyticsData.totalExpense = Number(sum.totalExpense);
          this.analyticsData.netSavings = this.analyticsData.totalIncome - this.analyticsData.totalExpense;
          if (this.analyticsData.totalIncome > 0) {
            this.analyticsData.savingsRate = Number(((this.analyticsData.netSavings / this.analyticsData.totalIncome) * 100).toFixed(2));
          }
          if (sum.totalTransactions != null) this.analyticsData.totalTransactions = sum.totalTransactions;
        }
      },
      error: () => {}
    });

    this.reportService.getCategoryReport().subscribe({
      next: (res) => {
        if (res && res.length > 0) {
          const totalSpent = res.reduce((acc, c) => acc + Number(c.totalAmount), 0);
          if (totalSpent > 0) {
            const colors = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];
            this.categoryBreakdown = res.map((c, i) => ({
              name: c.categoryName,
              percentage: Math.round((Number(c.totalAmount) / totalSpent) * 100),
              color: colors[i % colors.length]
            }));
            if (this.categoryChart) {
              this.categoryChart.data.labels = this.categoryBreakdown.map(c => c.name);
              this.categoryChart.data.datasets[0].data = this.categoryBreakdown.map(c => c.percentage);
              this.categoryChart.update();
            }
          }
        }
      },
      error: () => {}
    });
  }

  initTrendChart(): void {
    if (!this.monthlyTrendCanvas) return;
    const ctx = this.monthlyTrendCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.trendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
          {
            label: 'Income',
            data: [4200, 4800, 5100, 4900, 5820, 6100],
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            tension: 0.4,
            fill: true
          },
          {
            label: 'Expense',
            data: [2800, 3100, 3500, 2900, 3450, 3200],
            borderColor: '#EF4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            tension: 0.4,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', align: 'end' }
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: '#F1F5F9' }, ticks: { callback: (v) => '₹' + v } }
        }
      }
    });
  }

  initCategoryChart(): void {
    if (!this.spendingCategoryCanvas) return;
    const ctx = this.spendingCategoryCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: this.categoryBreakdown.map(c => c.name),
        datasets: [{
          data: this.categoryBreakdown.map(c => c.percentage),
          backgroundColor: this.categoryBreakdown.map(c => c.color),
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: { legend: { display: false } }
      }
    });
  }
}
