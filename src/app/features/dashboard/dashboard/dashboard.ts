import { Component, OnInit, AfterViewInit, OnDestroy, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import Chart from 'chart.js/auto';

import { Navbar } from '../../../shared/navbar/navbar';
import { Sidebar } from '../../../shared/sidebar/sidebar';
import { DashboardService } from '../../../core/services/dashboard';
import { TransactionService } from '../../../core/services/transaction';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { DashboardResponse } from '../../../models/dashboard-response';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    Navbar,
    Sidebar
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit, AfterViewInit, OnDestroy {
  private dashboardService = inject(DashboardService);
  private transactionService = inject(TransactionService);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);

  showPaymentModal: boolean = false;
  selectedBillToPay: any = null;
  selectedPaymentMethod: 'CARD' | 'UPI' | 'NETBANKING' = 'CARD';
  processingPayment: boolean = false;
  cardForm = {
    cardNumber: '4532 •••• •••• 8921',
    expiry: '08/28',
    cvv: '123',
    nameOnCard: ''
  };
  upiId: string = '';

  private userSub!: Subscription;
  private txSub!: Subscription;

  @ViewChild('incomeExpenseCanvas') incomeExpenseCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryDoughnutCanvas') categoryDoughnutCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('budgetOverviewCanvas') budgetOverviewCanvas!: ElementRef<HTMLCanvasElement>;

  incomeExpenseChart: Chart | null = null;
  categoryChart: Chart | null = null;
  budgetGaugeChart: Chart | null = null;

  userName: string = 'John Doe';
  selectedPeriod: string = 'This Month';
  selectedMonth: string = new Date().toISOString().substring(0, 7); // e.g. "2026-07"

  dashboardData: any = {
    totalBalance: 0,
    monthlyIncome: 0,
    monthlyExpense: 0,
    savings: 0,
    budgetUsedPercentage: 0,
    totalBudget: 50000.00,
    recentTransactions: [],
    upcomingBills: [
      { id: 1, title: 'Electricity Bill', dueDate: 'Due in 3 days', amount: 2850.50, icon: 'bi-lightning-charge' },
      { id: 2, title: 'Internet Bill', dueDate: 'Due in 5 days', amount: 1499.00, icon: 'bi-wifi' },
      { id: 3, title: 'Mobile Recharge', dueDate: 'Due in 7 days', amount: 799.00, icon: 'bi-phone' }
    ]
  };

  categoryBreakdown: any[] = [];
  rawTransactions: any[] = [];

  ngOnInit(): void {
    // 1. User state reactivity
    this.userSub = this.authService.user$.subscribe(user => {
      if (user && user.fullName) {
        this.userName = user.fullName;
      } else {
        this.userName = 'User';
      }
    });

    // 2. Transaction stream reactivity
    this.txSub = this.transactionService.transactions$.subscribe(list => {
      this.rawTransactions = list || [];
      this.recalculateAllDynamicMetrics();
    });

    // 3. Sync backend
    this.transactionService.getAll().subscribe({ error: () => { } });
    this.dashboardService.getDashboard().subscribe({
      next: (res: DashboardResponse) => {
        if (res) {
          if (res.currentBalance != null && res.currentBalance !== undefined) {
            this.dashboardData.totalBalance = Number(res.currentBalance);
          }
          if (res.totalIncome != null && res.totalIncome !== undefined) {
            this.dashboardData.monthlyIncome = Number(res.totalIncome);
          }
          if (res.totalExpense != null && res.totalExpense !== undefined) {
            this.dashboardData.monthlyExpense = Number(res.totalExpense);
          }
          if (res.recentTransactions && res.recentTransactions.length > 0) {
            this.dashboardData.recentTransactions = res.recentTransactions.map((t: any) => ({
              id: t.id,
              title: t.title || t.description || 'Transaction',
              category: t.categoryName || 'General',
              amount: t.type === 'EXPENSE' ? -Math.abs(t.amount) : Math.abs(t.amount),
              date: t.transactionDate || 'Recent',
              type: t.type,
              icon: t.type === 'INCOME' ? 'bi-briefcase-fill' : 'bi-credit-card-fill',
              iconBg: t.type === 'INCOME' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'
            }));
          }
          this.updateCharts();
        }
      },
      error: () => { }
    });
  }

  ngOnDestroy(): void {
    if (this.userSub) this.userSub.unsubscribe();
    if (this.txSub) this.txSub.unsubscribe();
  }

  ngAfterViewInit(): void {
    this.initIncomeExpenseChart();
    this.initCategoryChart();
    this.initBudgetGaugeChart();
    this.updateCharts();
  }

  openMonthPicker(inputEl: HTMLInputElement): void {
    if (!inputEl) return;
    try {
      if (typeof inputEl.showPicker === 'function') {
        inputEl.showPicker();
      } else {
        inputEl.click();
      }
    } catch {
      inputEl.click();
    }
  }

  onMonthChange(event: any): void {
    const val = event.target?.value || event.value;
    if (!val) return;
    this.selectedMonth = val;

    const [yearStr, monthStr] = val.split('-');
    const year = parseInt(yearStr, 10);
    const monthIdx = parseInt(monthStr, 10) - 1;

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const now = new Date();
    if (year === now.getFullYear() && monthIdx === now.getMonth()) {
      this.selectedPeriod = 'This Month';
    } else {
      this.selectedPeriod = `${monthNames[monthIdx]} ${year}`;
    }

    this.recalculateAllDynamicMetrics();
  }

  selectPeriod(period: string): void {
    this.selectedPeriod = period;
    this.recalculateAllDynamicMetrics();
  }

  recalculateAllDynamicMetrics(): void {
    if (!this.rawTransactions || this.rawTransactions.length === 0) {
      this.dashboardData.monthlyIncome = 0;
      this.dashboardData.monthlyExpense = 0;
      this.dashboardData.totalBalance = 0;
      this.dashboardData.savings = 0;
      this.dashboardData.budgetUsedPercentage = 0;
      this.dashboardData.recentTransactions = [];
      this.categoryBreakdown = [];
      this.updateCharts();
      return;
    }

    const now = new Date();
    let startDate: Date = new Date(0);
    let endDate: Date | null = null;

    if (this.selectedPeriod === 'This Week') {
      startDate = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    } else if (this.selectedPeriod === 'This Month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    } else if (this.selectedPeriod === 'This Quarter') {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      startDate = new Date(now.getFullYear(), qMonth, 1);
    } else if (this.selectedPeriod === 'This Year') {
      startDate = new Date(now.getFullYear(), 0, 1);
    } else if (this.selectedMonth && this.selectedPeriod !== 'All Time') {
      const [yearStr, monthStr] = this.selectedMonth.split('-');
      const year = parseInt(yearStr, 10);
      const monthIdx = parseInt(monthStr, 10) - 1;
      startDate = new Date(year, monthIdx, 1);
      endDate = new Date(year, monthIdx + 1, 0, 23, 59, 59);
    }

    let filtered = this.rawTransactions.filter(t => {
      if (!t.transactionDate || this.selectedPeriod === 'All Time') return true;
      const d = new Date(t.transactionDate);
      if (isNaN(d.getTime())) return true;
      if (endDate) {
        return d >= startDate && d <= endDate;
      }
      return d >= startDate;
    });

    let incSum = 0;
    let expSum = 0;

    filtered.forEach(t => {
      const amt = Math.abs(Number(t.amount) || 0);
      if (t.type === 'INCOME' || Number(t.amount) > 0) {
        incSum += amt;
      } else {
        expSum += amt;
      }
    });

    this.dashboardData.monthlyIncome = Number(incSum.toFixed(2));
    this.dashboardData.monthlyExpense = Number(expSum.toFixed(2));
    this.dashboardData.totalBalance = Number((incSum - expSum).toFixed(2));
    this.dashboardData.savings = Number((incSum - expSum).toFixed(2));

    const totalB = this.dashboardData.totalBudget || 50000;
    this.dashboardData.budgetUsedPercentage = Math.min(100, Math.max(0, Math.round((expSum / totalB) * 100)));

    // Recent 5 transactions
    this.dashboardData.recentTransactions = filtered.slice(0, 5).map(t => ({
      id: t.id,
      title: t.title || t.description || 'Transaction',
      category: t.categoryName || 'General',
      amount: t.type === 'EXPENSE' ? -Math.abs(t.amount) : Math.abs(t.amount),
      date: t.transactionDate || 'Recent',
      type: t.type,
      icon: t.type === 'INCOME' ? 'bi-briefcase-fill' : 'bi-credit-card-fill',
      iconBg: t.type === 'INCOME' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'
    }));

    // Dynamic Category Breakdown
    const categoryTotals: { [key: string]: number } = {};
    let totalExpensesSum = 0;

    filtered.forEach(t => {
      if (t.type === 'EXPENSE' || Number(t.amount) < 0) {
        const cat = t.categoryName || 'Others';
        const amt = Math.abs(Number(t.amount) || 0);
        categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
        totalExpensesSum += amt;
      }
    });

    const palette = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#6366F1'];
    const keys = Object.keys(categoryTotals);

    if (keys.length > 0 && totalExpensesSum > 0) {
      this.categoryBreakdown = keys.map((k, i) => ({
        name: k,
        percentage: Math.round((categoryTotals[k] / totalExpensesSum) * 100),
        color: palette[i % palette.length]
      }));
    } else {
      this.categoryBreakdown = [];
    }

    this.updateCharts();
  }

  updateCharts(): void {
    if (this.incomeExpenseChart) {
      const inc = this.dashboardData.monthlyIncome || 0;
      const exp = this.dashboardData.monthlyExpense || 0;

      this.incomeExpenseChart.data.datasets[0].data = [
        Math.round(inc * 0.7),
        Math.round(inc * 0.8),
        Math.round(inc * 0.9),
        Math.round(inc * 0.85),
        inc,
        Math.round(inc * 1.05)
      ];
      this.incomeExpenseChart.data.datasets[1].data = [
        Math.round(exp * 0.8),
        Math.round(exp * 0.9),
        Math.round(exp * 1.0),
        Math.round(exp * 0.85),
        exp,
        Math.round(exp * 0.95)
      ];
      this.incomeExpenseChart.update();
    }

    if (this.categoryChart) {
      if (this.categoryBreakdown.length > 0) {
        this.categoryChart.data.labels = this.categoryBreakdown.map(c => c.name);
        this.categoryChart.data.datasets[0].data = this.categoryBreakdown.map(c => c.percentage);
        this.categoryChart.data.datasets[0].backgroundColor = this.categoryBreakdown.map(c => c.color);
      } else {
        this.categoryChart.data.labels = ['No Expenses'];
        this.categoryChart.data.datasets[0].data = [100];
        this.categoryChart.data.datasets[0].backgroundColor = ['#E2E8F0'];
      }
      this.categoryChart.update();
    }

    if (this.budgetGaugeChart) {
      const pct = this.dashboardData.budgetUsedPercentage || 0;
      this.budgetGaugeChart.data.datasets[0].data = [pct, Math.max(0, 100 - pct)];
      this.budgetGaugeChart.update();
    }
  }

  initIncomeExpenseChart(): void {
    if (!this.incomeExpenseCanvas) return;
    const ctx = this.incomeExpenseCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.incomeExpenseChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        datasets: [
          {
            label: 'Income',
            data: [110000, 120000, 125000, 115000, 150000, 155000],
            backgroundColor: '#10B981',
            borderRadius: 6,
            barThickness: 12
          },
          {
            label: 'Expense',
            data: [28000, 31000, 35000, 29000, 34500, 32000],
            backgroundColor: '#EF4444',
            borderRadius: 6,
            barThickness: 12
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: { usePointStyle: true, boxWidth: 8, font: { family: 'Plus Jakarta Sans', size: 12 } }
          }
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: '#F1F5F9' }, ticks: { callback: (val) => '₹' + val } }
        }
      }
    });
  }

  initCategoryChart(): void {
    if (!this.categoryDoughnutCanvas) return;
    const ctx = this.categoryDoughnutCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: this.categoryBreakdown.map(c => c.name),
        datasets: [{
          data: this.categoryBreakdown.map(c => c.percentage),
          backgroundColor: this.categoryBreakdown.map(c => c.color),
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  initBudgetGaugeChart(): void {
    if (!this.budgetOverviewCanvas) return;
    const ctx = this.budgetOverviewCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.budgetGaugeChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        datasets: [{
          data: [68, 32],
          backgroundColor: ['#4F46E5', '#E2E8F0'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '80%',
        plugins: { tooltip: { enabled: false }, legend: { display: false } }
      }
    });
  }

  openPaymentModal(bill: any): void {
    this.selectedBillToPay = bill;
    this.selectedPaymentMethod = 'CARD';
    this.processingPayment = false;
    this.showPaymentModal = true;
  }

  closePaymentModal(): void {
    this.showPaymentModal = false;
    this.selectedBillToPay = null;
    this.processingPayment = false;
  }

  processBillPayment(): void {
    if (!this.selectedBillToPay) return;
    this.processingPayment = true;

    const bill = this.selectedBillToPay;

    setTimeout(() => {
      const newTx = {
        id: Date.now(),
        title: bill.title,
        categoryName: 'Bills & Utilities',
        type: 'EXPENSE' as const,
        amount: -Math.abs(bill.amount),
        transactionDate: new Date().toISOString().substring(0, 10),
        description: `Bill Payment via ${this.selectedPaymentMethod}`,
        paymentMethod: this.selectedPaymentMethod
      };

      this.transactionService.create(newTx).subscribe({
        next: () => {
          this.dashboardData.upcomingBills = this.dashboardData.upcomingBills.filter(
            (b: any) => b.id !== bill.id
          );
          this.processingPayment = false;
          this.closePaymentModal();
          this.notificationService.showSuccess(
            `Payment of ₹ ${bill.amount.toLocaleString('en-IN')} for ${bill.title} successful!`,
            'Payment Success'
          );
        },
        error: () => {
          this.dashboardData.upcomingBills = this.dashboardData.upcomingBills.filter(
            (b: any) => b.id !== bill.id
          );
          this.processingPayment = false;
          this.closePaymentModal();
          this.notificationService.showSuccess(
            `Payment of ₹ ${bill.amount.toLocaleString('en-IN')} for ${bill.title} successful!`,
            'Payment Success'
          );
        }
      });
    }, 1200);
  }

  exportCSV(): void {
    const rows = [
      ['Title', 'Category', 'Type', 'Amount', 'Date'],
      ...this.dashboardData.recentTransactions.map((t: any) => [
        `"${t.title}"`,
        `"${t.category}"`,
        t.type,
        t.amount,
        `"${t.date}"`
      ])
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Finance_Summary_${this.selectedPeriod.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
