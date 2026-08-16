import { Component, HostListener, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TransactionService } from '../../core/services/transaction';
import { CategoryService } from '../../core/services/category';
import { BudgetService } from '../../core/services/budget';

interface NavigationItem {
  name: string;
  route: string;
  icon: string;
  description: string;
}

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './global-search.html',
  styleUrl: './global-search.css'
})
export class GlobalSearch implements OnInit {
  Math = Math;
  private router = inject(Router);
  private transactionService = inject(TransactionService);
  private categoryService = inject(CategoryService);
  private budgetService = inject(BudgetService);

  isOpen = signal<boolean>(false);
  query = signal<string>('');

  navigationItems: NavigationItem[] = [
    { name: 'Dashboard', route: '/dashboard', icon: 'bi-grid-1x2', description: 'Overview, stats and financial summary' },
    { name: 'Transactions', route: '/transactions', icon: 'bi-receipt', description: 'View, add, search & filter all transactions' },
    { name: 'Categories', route: '/categories', icon: 'bi-folder', description: 'Manage income and expense categories' },
    { name: 'Budgets', route: '/budgets', icon: 'bi-pie-chart', description: 'Set spending limits & track category budgets' },
    { name: 'Analytics', route: '/analytics', icon: 'bi-graph-up', description: 'Deep financial charts & spending trends' },
    { name: 'Goals', route: '/goals', icon: 'bi-trophy', description: 'Savings goals & target tracking' },
    { name: 'Reports', route: '/reports', icon: 'bi-file-earmark-bar-graph', description: 'Downloadable financial statements' },
    { name: 'Profile', route: '/profile', icon: 'bi-person', description: 'User account settings & preferences' }
  ];

  transactions = signal<any[]>([]);
  categories = signal<any[]>([]);
  budgets = signal<any[]>([]);

  ngOnInit(): void {
    this.transactionService.transactions$.subscribe(list => this.transactions.set(list || []));
    this.categoryService.getAll().subscribe({ next: data => this.categories.set(data || []) });
    this.budgetService.getAll().subscribe({ next: data => this.budgets.set(data || []) });
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.toggleOpen();
    } else if (event.key === 'Escape' && this.isOpen()) {
      this.close();
    }
  }

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
    this.query.set('');
  }

  toggleOpen(): void {
    this.isOpen.update(v => !v);
  }

  filteredNav = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) return this.navigationItems;
    return this.navigationItems.filter(item =>
      item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
    );
  });

  filteredTransactions = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) return [];
    return this.transactions().filter(t =>
      (t.title || '').toLowerCase().includes(q) ||
      (t.categoryName || '').toLowerCase().includes(q) ||
      (t.description || '').toLowerCase().includes(q) ||
      (t.paymentMethod || '').toLowerCase().includes(q)
    ).slice(0, 5);
  });

  filteredCategories = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) return [];
    return this.categories().filter(c =>
      (c.name || '').toLowerCase().includes(q) || (c.type || '').toLowerCase().includes(q)
    ).slice(0, 4);
  });

  filteredBudgets = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) return [];
    return this.budgets().filter(b =>
      (b.name || b.categoryName || '').toLowerCase().includes(q)
    ).slice(0, 4);
  });

  hasResults = computed(() => {
    return this.filteredNav().length > 0 ||
      this.filteredTransactions().length > 0 ||
      this.filteredCategories().length > 0 ||
      this.filteredBudgets().length > 0;
  });

  navigateTo(route: string): void {
    this.close();
    this.router.navigateByUrl(route);
  }
}
