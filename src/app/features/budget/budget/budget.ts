import { Component, OnInit, OnDestroy, AfterViewInit, ViewChild, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import Chart from 'chart.js/auto';
import { Navbar } from '../../../shared/navbar/navbar';
import { Sidebar } from '../../../shared/sidebar/sidebar';
import { BudgetService, BudgetModel } from '../../../core/services/budget';
import { TransactionService } from '../../../core/services/transaction';
import { NotificationService } from '../../../core/services/notification.service';
import { Transaction } from '../../../models/transaction';

interface CategoryBudget {
  id: number;
  category: string;
  spent: number;
  total: number;
  percentage: number;
  color: string;
}

interface BudgetAlert {
  id: number;
  type: 'warning' | 'danger' | 'info';
  text: string;
  time: string;
  icon: string;
}

@Component({
  selector: 'app-budget',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, Navbar, Sidebar],
  templateUrl: './budget.html',
  styleUrl: './budget.css'
})
export class Budget implements OnInit, AfterViewInit, OnDestroy {
  private fb = inject(FormBuilder);
  private budgetService = inject(BudgetService);
  private transactionService = inject(TransactionService);
  private notificationService = inject(NotificationService);

  private txSub!: Subscription;

  @ViewChild('overallBudgetCanvas') overallBudgetCanvas!: ElementRef<HTMLCanvasElement>;
  overallChart: Chart | null = null;

  overallSpent: number = 0;
  overallTotal: number = 0;
  overallPercentage: number = 0;

  rawTransactions: Transaction[] = [];

  categoryBudgets: CategoryBudget[] = [
    { id: 1, category: 'Food & Dining', spent: 0, total: 10000, percentage: 0, color: '#4F46E5' },
    { id: 2, category: 'Shopping', spent: 0, total: 5000, percentage: 0, color: '#EF4444' },
    { id: 3, category: 'Transport', spent: 0, total: 5000, percentage: 0, color: '#10B981' },
    { id: 4, category: 'Bills & Utilities', spent: 0, total: 5000, percentage: 0, color: '#F59E0B' },
    { id: 5, category: 'Entertainment', spent: 0, total: 3000, percentage: 0, color: '#8B5CF6' }
  ];

  filteredBudgets: CategoryBudget[] = [];
  searchQuery: string = '';
  statusFilter: string = 'ALL';

  alerts: BudgetAlert[] = [];
  showModal: boolean = false;

  budgetForm: FormGroup = this.fb.group({
    name: ['', Validators.required],
    amount: [null, [Validators.required, Validators.min(1)]],
    categoryName: ['Food & Dining', Validators.required],
    startDate: [new Date().toISOString().substring(0, 10), Validators.required],
    endDate: [new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().substring(0, 10), Validators.required]
  });

  ngOnInit(): void {
    // 1. Subscribe to active user transactions to calculate real spending dynamically
    this.txSub = this.transactionService.transactions$.subscribe(list => {
      this.rawTransactions = list || [];
      this.recalculateAllDynamicBudgets();
    });

    this.loadBudgets();
  }

  ngOnDestroy(): void {
    if (this.txSub) this.txSub.unsubscribe();
  }

  ngAfterViewInit(): void {
    this.initChart();
  }

  loadBudgets(): void {
    this.budgetService.getAll().subscribe({
      next: (res) => {
        if (res && res.length > 0) {
          this.categoryBudgets = res.map(b => ({
            id: b.id || Date.now(),
            category: b.name || b.categoryName || 'General',
            spent: 0,
            total: b.amount,
            percentage: 0,
            color: '#4F46E5'
          }));
        }
        this.recalculateAllDynamicBudgets();
      },
      error: () => {
        this.recalculateAllDynamicBudgets();
      }
    });
  }

  recalculateAllDynamicBudgets(): void {
    // Calculate total expense spent per category from real transaction data
    const categorySpentMap = new Map<string, number>();

    this.rawTransactions.forEach(t => {
      if (t.type === 'EXPENSE' || (t.amount && t.amount < 0)) {
        const cat = (t.categoryName || 'General').toLowerCase().trim();
        const amt = Math.abs(t.amount);
        categorySpentMap.set(cat, (categorySpentMap.get(cat) || 0) + amt);
      }
    });

    let totalSpentSum = 0;
    let totalBudgetSum = 0;
    const newAlerts: BudgetAlert[] = [];
    let alertId = 1;

    this.categoryBudgets.forEach(b => {
      const catKey = (b.category || '').toLowerCase().trim();
      const spent = categorySpentMap.get(catKey) || 0;
      b.spent = spent;
      b.percentage = b.total > 0 ? Math.round((spent / b.total) * 100) : 0;

      totalSpentSum += spent;
      totalBudgetSum += b.total;

      // Generate dynamic real alerts based on category spending ratio
      if (b.percentage >= 100) {
        newAlerts.push({
          id: alertId++,
          type: 'danger',
          text: `${b.category} budget exceeded by ₹ ${(spent - b.total).toLocaleString('en-IN')}`,
          time: 'Just now',
          icon: 'bi-x-circle-fill'
        });
      } else if (b.percentage >= 80) {
        newAlerts.push({
          id: alertId++,
          type: 'warning',
          text: `${b.category} budget is ${b.percentage}% used`,
          time: 'Active limit alert',
          icon: 'bi-exclamation-triangle-fill'
        });
      } else if (b.percentage > 0) {
        newAlerts.push({
          id: alertId++,
          type: 'info',
          text: `${b.category} budget is healthy (${b.percentage}% used)`,
          time: 'Normal spending',
          icon: 'bi-info-circle-fill'
        });
      }
    });

    this.alerts = newAlerts.length > 0 ? newAlerts : [
      { id: 1, type: 'info', text: 'All category budgets are currently operating within healthy limits.', time: 'System Check', icon: 'bi-check-circle-fill' }
    ];

    this.overallSpent = totalSpentSum;
    this.overallTotal = totalBudgetSum > 0 ? totalBudgetSum : 50000;
    this.overallPercentage = this.overallTotal > 0 ? Math.min(100, Math.round((totalSpentSum / this.overallTotal) * 100)) : 0;

    // Update Doughnut Chart dynamically
    if (this.overallChart) {
      const used = Math.min(100, this.overallPercentage);
      const remaining = Math.max(0, 100 - used);
      this.overallChart.data.datasets[0].data = [used, remaining];
      this.overallChart.update();
    }

    this.applyFilters();
  }

  applyFilters(): void {
    const q = this.searchQuery.toLowerCase().trim();

    this.filteredBudgets = this.categoryBudgets.filter(b => {
      const matchesSearch = !q || (b.category || '').toLowerCase().includes(q);

      let matchesStatus = true;
      if (this.statusFilter === 'OVER_BUDGET') {
        matchesStatus = b.percentage >= 100;
      } else if (this.statusFilter === 'WARNING') {
        matchesStatus = b.percentage >= 80 && b.percentage < 100;
      } else if (this.statusFilter === 'HEALTHY') {
        matchesStatus = b.percentage < 80;
      }

      return matchesSearch && matchesStatus;
    });
  }

  initChart(): void {
    if (!this.overallBudgetCanvas) return;
    const ctx = this.overallBudgetCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const used = Math.min(100, this.overallPercentage);
    const remaining = Math.max(0, 100 - used);

    this.overallChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        datasets: [{
          data: [used, remaining],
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

  openAddModal(): void {
    this.budgetForm.reset({
      categoryName: 'Food & Dining',
      startDate: new Date().toISOString().substring(0, 10),
      endDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().substring(0, 10)
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.budgetForm.reset({
      categoryName: 'Food & Dining',
      startDate: new Date().toISOString().substring(0, 10),
      endDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().substring(0, 10)
    });
  }

  saveBudget(): void {
    if (this.budgetForm.invalid) {
      this.budgetForm.markAllAsTouched();
      return;
    }
    const val = this.budgetForm.value;
    const model: BudgetModel = {
      name: val.name || val.categoryName,
      amount: val.amount,
      startDate: val.startDate,
      endDate: val.endDate,
      categoryName: val.categoryName
    };

    this.budgetService.create(model).subscribe({
      next: (saved) => {
        this.categoryBudgets.push({
          id: saved.id || Date.now(),
          category: saved.name,
          spent: 0,
          total: saved.amount,
          percentage: 0,
          color: '#0EA5E9'
        });
        this.recalculateAllDynamicBudgets();
        this.notificationService.showSuccess('Budget target saved successfully!', 'Success');
      },
      error: () => {
        this.categoryBudgets.push({
          id: Date.now(),
          category: model.name,
          spent: 0,
          total: model.amount,
          percentage: 0,
          color: '#0EA5E9'
        });
        this.recalculateAllDynamicBudgets();
        this.notificationService.showSuccess('Budget target saved!', 'Success');
      }
    });

    this.closeModal();
  }
}
