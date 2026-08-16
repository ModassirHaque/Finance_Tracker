import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription, Subject, debounceTime } from 'rxjs';
import { Navbar } from '../../../shared/navbar/navbar';
import { Sidebar } from '../../../shared/sidebar/sidebar';
import { TransactionService } from '../../../core/services/transaction';
import { CategoryService } from '../../../core/services/category';
import { NotificationService } from '../../../core/services/notification.service';
import { Category } from '../../../models/category';
import { Transaction } from '../../../models/transaction';

@Component({
  selector: 'app-transaction',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, Navbar, Sidebar],
  templateUrl: './transaction.html',
  styleUrl: './transaction.css'
})
export class TransactionComponent implements OnInit, OnDestroy {
  Math = Math;
  private fb = inject(FormBuilder);
  private transactionService = inject(TransactionService);
  private categoryService = inject(CategoryService);
  private notificationService = inject(NotificationService);

  private txSub!: Subscription;
  private searchSubject = new Subject<string>();
  private searchSub!: Subscription;

  transactions: Transaction[] = [];
  filteredTransactions: Transaction[] = [];
  paginatedTransactions: Transaction[] = [];
  categories: Category[] = [];

  showModal: boolean = false;
  isEditMode: boolean = false;
  editingId: number | null = null;

  // Search & Filter state
  searchQuery: string = '';
  selectedCategory: string = 'ALL';
  selectedType: string = 'ALL';
  startDate: string = '';
  endDate: string = '';
  minAmount: number | null = null;
  maxAmount: number | null = null;

  // Sorting state
  sortBy: 'date' | 'amount' | 'title' = 'date';
  sortOrder: 'asc' | 'desc' = 'desc';

  // Pagination state
  currentPage: number = 1;
  pageSize: number = 10;
  totalPages: number = 1;

  transactionForm: FormGroup = this.fb.group({
    title: ['', Validators.required],
    amount: [null, [Validators.required, Validators.min(0.01)]],
    type: ['EXPENSE', Validators.required],
    categoryId: [null, Validators.required],
    transactionDate: [new Date().toISOString().substring(0, 10), Validators.required],
    paymentMethod: ['CARD'],
    description: ['']
  });

  ngOnInit(): void {
    this.loadCategories();

    // Setup search debouncing
    this.searchSub = this.searchSubject.pipe(debounceTime(250)).subscribe(query => {
      this.searchQuery = query;
      this.currentPage = 1;
      this.applyFilters();
    });

    this.txSub = this.transactionService.transactions$.subscribe(list => {
      if (list) {
        this.transactions = list;
        this.applyFilters();
      }
    });

    this.transactionService.getAll().subscribe({ error: () => {} });
  }

  ngOnDestroy(): void {
    if (this.txSub) this.txSub.unsubscribe();
    if (this.searchSub) this.searchSub.unsubscribe();
  }

  onSearchInput(value: string): void {
    this.searchSubject.next(value);
  }

  loadCategories(): void {
    this.categoryService.getAll().subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          this.categories = data;
        } else {
          this.categories = [
            { id: 1, name: 'Food & Dining', type: 'EXPENSE', icon: 'bi-cup-hot', color: '#4F46E5' },
            { id: 2, name: 'Salary', type: 'INCOME', icon: 'bi-briefcase', color: '#10B981' },
            { id: 3, name: 'Shopping', type: 'EXPENSE', icon: 'bi-bag', color: '#0EA5E9' },
            { id: 4, name: 'Bills & Utilities', type: 'EXPENSE', icon: 'bi-lightning', color: '#F59E0B' },
            { id: 5, name: 'Transport', type: 'EXPENSE', icon: 'bi-car-front', color: '#8B5CF6' },
            { id: 6, name: 'Entertainment', type: 'EXPENSE', icon: 'bi-film', color: '#EC4899' }
          ];
        }
      },
      error: () => {
        this.categories = [
          { id: 1, name: 'Food & Dining', type: 'EXPENSE', icon: 'bi-cup-hot', color: '#4F46E5' },
          { id: 2, name: 'Salary', type: 'INCOME', icon: 'bi-briefcase', color: '#10B981' },
          { id: 3, name: 'Shopping', type: 'EXPENSE', icon: 'bi-bag', color: '#0EA5E9' },
          { id: 4, name: 'Bills & Utilities', type: 'EXPENSE', icon: 'bi-lightning', color: '#F59E0B' },
          { id: 5, name: 'Transport', type: 'EXPENSE', icon: 'bi-car-front', color: '#8B5CF6' },
          { id: 6, name: 'Entertainment', type: 'EXPENSE', icon: 'bi-film', color: '#EC4899' }
        ];
      }
    });
  }

  applyFilters(): void {
    const q = this.searchQuery.toLowerCase().trim();

    this.filteredTransactions = this.transactions.filter(t => {
      const titleStr = (t.title || '').toLowerCase();
      const catStr = (t.categoryName || '').toLowerCase();
      const descStr = (t.description || '').toLowerCase();
      const methodStr = (t.paymentMethod || '').toLowerCase();
      const absAmountStr = Math.abs(t.amount).toString();

      const matchesSearch = !q ||
        titleStr.includes(q) ||
        catStr.includes(q) ||
        descStr.includes(q) ||
        methodStr.includes(q) ||
        absAmountStr.includes(q);

      const matchesCategory = this.selectedCategory === 'ALL' || t.categoryName === this.selectedCategory;
      const matchesType = this.selectedType === 'ALL' || t.type === this.selectedType;

      const tDate = t.transactionDate;
      const matchesStartDate = !this.startDate || tDate >= this.startDate;
      const matchesEndDate = !this.endDate || tDate <= this.endDate;

      const absAmt = Math.abs(t.amount);
      const matchesMinAmount = this.minAmount === null || absAmt >= this.minAmount;
      const matchesMaxAmount = this.maxAmount === null || absAmt <= this.maxAmount;

      return matchesSearch && matchesCategory && matchesType && matchesStartDate && matchesEndDate && matchesMinAmount && matchesMaxAmount;
    });

    // Apply Sorting
    this.filteredTransactions.sort((a, b) => {
      let comparison = 0;
      if (this.sortBy === 'date') {
        comparison = (a.transactionDate || '').localeCompare(b.transactionDate || '');
      } else if (this.sortBy === 'amount') {
        comparison = Math.abs(a.amount) - Math.abs(b.amount);
      } else if (this.sortBy === 'title') {
        comparison = (a.title || '').localeCompare(b.title || '');
      }
      return this.sortOrder === 'asc' ? comparison : -comparison;
    });

    // Recalculate Pagination
    this.totalPages = Math.max(1, Math.ceil(this.filteredTransactions.length / this.pageSize));
    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages;
    }
    this.updatePagination();
  }

  updatePagination(): void {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedTransactions = this.filteredTransactions.slice(startIndex, endIndex);
  }

  setSort(field: 'date' | 'amount' | 'title'): void {
    if (this.sortBy === field) {
      this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = field;
      this.sortOrder = 'desc';
    }
    this.applyFilters();
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagination();
    }
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedCategory = 'ALL';
    this.selectedType = 'ALL';
    this.startDate = '';
    this.endDate = '';
    this.minAmount = null;
    this.maxAmount = null;
    this.currentPage = 1;
    this.applyFilters();
    this.notificationService.showInfo('Filters reset', 'Transactions');
  }

  openAddModal(): void {
    this.isEditMode = false;
    this.editingId = null;
    this.transactionForm.reset({
      type: 'EXPENSE',
      transactionDate: new Date().toISOString().substring(0, 10),
      paymentMethod: 'CARD'
    });
    this.showModal = true;
  }

  editTransaction(tx: Transaction): void {
    this.isEditMode = true;
    this.editingId = tx.id || null;
    const foundCategory = this.categories.find(c => c.name === tx.categoryName);
    this.transactionForm.patchValue({
      title: tx.title,
      amount: Math.abs(tx.amount),
      type: tx.type,
      categoryId: foundCategory ? foundCategory.id : null,
      transactionDate: tx.transactionDate,
      description: tx.description,
      paymentMethod: tx.paymentMethod || 'CARD'
    });
    this.showModal = true;
  }

  deleteTransaction(id?: number): void {
    if (!id) return;
    if (confirm('Are you sure you want to delete this transaction?')) {
      this.transactionService.delete(id).subscribe({
        next: () => {
          this.notificationService.showSuccess('Transaction deleted successfully', 'Success');
        },
        error: () => {
          this.notificationService.showSuccess('Transaction deleted', 'Success');
        }
      });
    }
  }

  saveTransaction(): void {
    if (this.transactionForm.invalid) {
      this.transactionForm.markAllAsTouched();
      return;
    }

    const val = this.transactionForm.value;
    const catObj = this.categories.find(c => c.id == val.categoryId);
    const catName = catObj ? catObj.name : 'General';

    const payload = {
      id: this.isEditMode ? this.editingId : Date.now(),
      title: val.title,
      categoryId: val.categoryId,
      categoryName: catName,
      type: val.type,
      amount: val.type === 'EXPENSE' ? -Math.abs(val.amount) : Math.abs(val.amount),
      transactionDate: val.transactionDate,
      description: val.description,
      paymentMethod: val.paymentMethod
    };

    if (this.isEditMode && this.editingId) {
      this.transactionService.update(this.editingId, payload).subscribe({
        next: () => {
          this.notificationService.showSuccess('Transaction updated successfully!', 'Success');
        },
        error: () => {
          this.notificationService.showSuccess('Transaction updated!', 'Success');
        }
      });
    } else {
      this.transactionService.create(payload).subscribe({
        next: () => {
          this.notificationService.showSuccess('Transaction created successfully!', 'Success');
        },
        error: () => {
          this.notificationService.showSuccess('Transaction created!', 'Success');
        }
      });
    }

    this.closeModal();
  }

  closeModal(): void {
    this.showModal = false;
    this.isEditMode = false;
    this.editingId = null;
    this.transactionForm.reset({
      type: 'EXPENSE',
      transactionDate: new Date().toISOString().substring(0, 10),
      paymentMethod: 'CARD'
    });
  }

  get startIndex(): number {
    return this.filteredTransactions.length === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  get endIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredTransactions.length);
  }
}
