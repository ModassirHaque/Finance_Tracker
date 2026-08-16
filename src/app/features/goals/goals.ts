import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Navbar } from '../../shared/navbar/navbar';
import { Sidebar } from '../../shared/sidebar/sidebar';
import { NotificationService } from '../../core/services/notification.service';
import { TransactionService } from '../../core/services/transaction';

export interface GoalItem {
  id: number;
  title: string;
  saved: number;
  target: number;
  percentage: number;
  targetDate: string;
  icon: string;
}

@Component({
  selector: 'app-goals',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Navbar, Sidebar],
  templateUrl: './goals.html',
  styleUrl: './goals.css'
})
export class Goals implements OnInit {
  private fb = inject(FormBuilder);
  private notificationService = inject(NotificationService);
  private transactionService = inject(TransactionService);

  goals: GoalItem[] = [];
  showModal: boolean = false;
  showAddFundsModal: boolean = false;
  selectedGoalForDeposit: GoalItem | null = null;

  goalForm: FormGroup = this.fb.group({
    title: ['', Validators.required],
    savedAmount: [0, [Validators.required, Validators.min(0)]],
    targetAmount: [null, [Validators.required, Validators.min(1)]],
    targetDate: ['2025-12-31', Validators.required]
  });

  depositForm: FormGroup = this.fb.group({
    amount: [null, [Validators.required, Validators.min(0.01)]],
    paymentMethod: ['Bank Transfer', Validators.required],
    note: ['']
  });

  ngOnInit(): void {
    this.loadGoals();
  }

  loadGoals(): void {
    const saved = localStorage.getItem('smart_finance_goals');
    if (saved) {
      try {
        this.goals = JSON.parse(saved);
        return;
      } catch {}
    }
    // Initial defaults
    this.goals = [
      { id: 1, title: 'Buy a New Laptop', saved: 1300, target: 2000, percentage: 65, targetDate: '31 Dec, 2024', icon: 'bi-laptop' },
      { id: 2, title: 'Europe Trip', saved: 1500, target: 3000, percentage: 50, targetDate: '30 Jun, 2025', icon: 'bi-airplane' },
      { id: 3, title: 'Emergency Fund', saved: 3000, target: 5000, percentage: 60, targetDate: '31 Dec, 2025', icon: 'bi-shield-check' }
    ];
    this.persistGoals();
  }

  persistGoals(): void {
    localStorage.setItem('smart_finance_goals', JSON.stringify(this.goals));
  }

  openAddModal(): void {
    this.goalForm.reset({
      savedAmount: 0,
      targetDate: '2025-12-31'
    });
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveGoal(): void {
    if (this.goalForm.invalid) {
      this.goalForm.markAllAsTouched();
      return;
    }
    const val = this.goalForm.value;
    const savedAmt = Number(val.savedAmount) || 0;
    const pct = Math.min(100, Math.round((savedAmt / val.targetAmount) * 100));

    const newGoal: GoalItem = {
      id: Date.now(),
      title: val.title,
      saved: savedAmt,
      target: val.targetAmount,
      percentage: pct,
      targetDate: val.targetDate,
      icon: 'bi-star'
    };

    this.goals.unshift(newGoal);
    this.persistGoals();

    // If initial saved amount > 0, record as an Expense transaction so it reflects on Dashboard & Expenses
    if (savedAmt > 0) {
      const today = new Date().toISOString().substring(0, 10);
      this.transactionService.create({
        title: `Goal Contribution: ${val.title}`,
        categoryName: 'Savings & Investments',
        type: 'EXPENSE',
        amount: savedAmt,
        transactionDate: today,
        description: `Initial savings deposit for goal "${val.title}"`,
        paymentMethod: 'Bank Transfer'
      }).subscribe();
    }

    this.notificationService.showSuccess(`Savings goal "${val.title}" created!`, 'Success');
    this.closeModal();
  }

  openAddFundsModal(goal: GoalItem): void {
    this.selectedGoalForDeposit = goal;
    this.depositForm.reset({
      amount: null,
      paymentMethod: 'Bank Transfer',
      note: ''
    });
    this.showAddFundsModal = true;
  }

  closeAddFundsModal(): void {
    this.showAddFundsModal = false;
    this.selectedGoalForDeposit = null;
  }

  submitDeposit(): void {
    if (this.depositForm.invalid || !this.selectedGoalForDeposit) {
      this.depositForm.markAllAsTouched();
      return;
    }

    const goal = this.selectedGoalForDeposit;
    const val = this.depositForm.value;
    const amount = parseFloat(val.amount);

    if (isNaN(amount) || amount <= 0) {
      this.notificationService.showWarning('Please enter a valid positive deposit amount', 'Invalid Amount');
      return;
    }

    // 1. Update goal savings state
    goal.saved += amount;
    goal.percentage = Math.min(100, Math.round((goal.saved / goal.target) * 100));
    this.persistGoals();

    // 2. Automatically record transaction as Expense & update dashboard & transactions
    const today = new Date().toISOString().substring(0, 10);
    const noteText = val.note ? ` (${val.note})` : '';

    this.transactionService.create({
      title: `Goal Contribution: ${goal.title}`,
      categoryName: 'Savings & Investments',
      type: 'EXPENSE',
      amount: amount,
      transactionDate: today,
      description: `Deposit of ₹ ${amount} added to goal "${goal.title}"${noteText}`,
      paymentMethod: val.paymentMethod || 'Bank Transfer'
    }).subscribe({
      next: () => {
        this.notificationService.showSuccess(
          `Added ₹ ${amount.toLocaleString('en-IN')} to "${goal.title}"! Expense recorded on Dashboard.`,
          'Deposit & Expense Saved'
        );
      },
      error: () => {
        this.notificationService.showSuccess(
          `Added ₹ ${amount.toLocaleString('en-IN')} to "${goal.title}"! Progress: ${goal.percentage}%`,
          'Savings Updated'
        );
      }
    });

    this.closeAddFundsModal();
  }

  addFunds(goal: GoalItem): void {
    this.openAddFundsModal(goal);
  }

  deleteGoal(id: number): void {
    if (confirm('Are you sure you want to remove this savings goal?')) {
      const g = this.goals.find(x => x.id === id);
      this.goals = this.goals.filter(g => g.id !== id);
      this.persistGoals();
      if (g) {
        this.notificationService.showSuccess(`Goal "${g.title}" removed`, 'Success');
      }
    }
  }
}

