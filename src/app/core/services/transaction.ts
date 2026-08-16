import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, tap, catchError } from 'rxjs';

import { environment } from './../../environments/environment';
import { Transaction } from '../../models/transaction';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/transactions`;

  private transactionsSubject = new BehaviorSubject<Transaction[]>([]);
  public transactions$ = this.transactionsSubject.asObservable();

  constructor() {
    // Dynamically switch isolated data bucket whenever active user changes
    this.authService.user$.subscribe(() => {
      const userList = this.loadFromStorage();
      this.transactionsSubject.next(userList);
    });
  }

  private getCurrentYearMonth(day: number): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private getStorageKey(): string {
    const user = this.authService.getUser();
    if (user && user.email) {
      return `smart_finance_txs_${user.email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    }
    return 'smart_finance_txs_guest';
  }

  private getInitialTransactionsForUser(): Transaction[] {
    const user = this.authService.getUser();
    const email = user?.email?.toLowerCase() || '';

    if (email.includes('google')) {
      return [
        { id: 101, title: 'Google Play Payout', categoryName: 'Salary', type: 'INCOME', amount: 185000.00, transactionDate: this.getCurrentYearMonth(25), description: 'App Store AdSense & Sales Revenue', paymentMethod: 'Bank Transfer' },
        { id: 102, title: 'Google Store - Pixel 8 Pro', categoryName: 'Shopping', type: 'EXPENSE', amount: -75000.00, transactionDate: this.getCurrentYearMonth(24), description: 'New flagship phone', paymentMethod: 'Card' },
        { id: 103, title: 'Google Cloud Platform', categoryName: 'Bills & Utilities', type: 'EXPENSE', amount: -4200.50, transactionDate: this.getCurrentYearMonth(22), description: 'Server hosting & Kubernetes', paymentMethod: 'Card' },
        { id: 104, title: 'Starbucks Reserve', categoryName: 'Food & Dining', type: 'EXPENSE', amount: -680.00, transactionDate: this.getCurrentYearMonth(21), description: 'Team meeting coffee', paymentMethod: 'UPI' }
      ];
    } else if (email.includes('github')) {
      return [
        { id: 201, title: 'GitHub Sponsors Income', categoryName: 'Salary', type: 'INCOME', amount: 95000.00, transactionDate: this.getCurrentYearMonth(25), description: 'Open source monthly sponsorships', paymentMethod: 'Bank Transfer' },
        { id: 202, title: 'Vercel Enterprise Hosting', categoryName: 'Bills & Utilities', type: 'EXPENSE', amount: -1800.00, transactionDate: this.getCurrentYearMonth(23), description: 'Frontend deployment & domain', paymentMethod: 'Card' },
        { id: 203, title: 'Keychron Mechanical Keyboard', categoryName: 'Shopping', type: 'EXPENSE', amount: -12500.00, transactionDate: this.getCurrentYearMonth(20), description: 'Custom Q1 Pro Keyboard', paymentMethod: 'UPI' },
        { id: 204, title: 'Freelance Frontend Audit', categoryName: 'Salary', type: 'INCOME', amount: 35000.00, transactionDate: this.getCurrentYearMonth(18), description: 'React architecture consulting', paymentMethod: 'Bank Transfer' }
      ];
    }

    // Default John Doe or general new user transactions
    return [
      { id: 1, title: 'Starbucks Coffee', categoryName: 'Food & Dining', type: 'EXPENSE', amount: -450.00, transactionDate: this.getCurrentYearMonth(25), description: 'Morning coffee', paymentMethod: 'Card' },
      { id: 2, title: 'Monthly Salary', categoryName: 'Salary', type: 'INCOME', amount: 125000.00, transactionDate: this.getCurrentYearMonth(25), description: 'Tech company payout', paymentMethod: 'Bank Transfer' },
      { id: 3, title: 'Amazon Shopping', categoryName: 'Shopping', type: 'EXPENSE', amount: -3500.00, transactionDate: this.getCurrentYearMonth(24), description: 'Wireless Headphones', paymentMethod: 'Card' },
      { id: 4, title: 'Electricity Bill', categoryName: 'Bills & Utilities', type: 'EXPENSE', amount: -2850.50, transactionDate: this.getCurrentYearMonth(23), description: 'State Electric power', paymentMethod: 'NetBanking' },
      { id: 5, title: 'Uber Ride', categoryName: 'Transport', type: 'EXPENSE', amount: -450.75, transactionDate: this.getCurrentYearMonth(23), description: 'Downtown trip', paymentMethod: 'UPI' },
      { id: 6, title: 'Freelance Work', categoryName: 'Salary', type: 'INCOME', amount: 25000.00, transactionDate: this.getCurrentYearMonth(22), description: 'UI redesign project', paymentMethod: 'Bank Transfer' }
    ];
  }

  private loadFromStorage(): Transaction[] {
    const key = this.getStorageKey();
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) return parsed;
      } catch {}
    }
    const initial = this.getInitialTransactionsForUser();
    this.saveToStorage(initial);
    return initial;
  }

  private saveToStorage(list: Transaction[]): void {
    const key = this.getStorageKey();
    localStorage.setItem(key, JSON.stringify(list));
    this.transactionsSubject.next(list);
  }

  /**
   * Get All Transactions from Backend with local fallback reactivity
   */
  getAll(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(this.apiUrl).pipe(
      tap((data) => {
        if (data && Array.isArray(data) && data.length > 0) {
          const formatted: Transaction[] = data.map((t: any) => ({
            id: t.id,
            title: t.title || t.description || 'Transaction',
            categoryName: t.categoryName || 'General',
            type: t.type,
            amount: t.type === 'EXPENSE' ? -Math.abs(t.amount) : Math.abs(t.amount),
            transactionDate: t.transactionDate,
            description: t.description,
            paymentMethod: t.paymentMethod || 'Card'
          }));
          this.saveToStorage(formatted);
        }
      }),
      catchError(() => {
        return of(this.transactionsSubject.value);
      })
    );
  }

  private mapPaymentMethod(pm: string): string {
    if (!pm) return 'CREDIT_CARD';
    const upper = pm.toUpperCase();
    if (upper.includes('CREDIT')) return 'CREDIT_CARD';
    if (upper.includes('DEBIT')) return 'DEBIT_CARD';
    if (upper.includes('CASH')) return 'CASH';
    if (upper.includes('UPI')) return 'UPI';
    if (upper.includes('NET') || upper.includes('BANK')) return 'NET_BANKING';
    if (upper.includes('WALLET')) return 'WALLET';
    if (upper === 'CARD') return 'CREDIT_CARD';
    return 'CREDIT_CARD';
  }

  getById(id: number): Observable<Transaction> {
    return this.http.get<Transaction>(`${this.apiUrl}/${id}`);
  }

  create(transaction: any): Observable<Transaction> {
    const catIdNum = transaction.categoryId && !isNaN(Number(transaction.categoryId))
      ? Number(transaction.categoryId)
      : null;

    const payload = {
      title: transaction.title,
      amount: Math.abs(Number(transaction.amount)),
      type: transaction.type,
      transactionDate: transaction.transactionDate || new Date().toISOString().substring(0, 10),
      description: transaction.description || '',
      paymentMethod: this.mapPaymentMethod(transaction.paymentMethod),
      categoryId: catIdNum
    };

    return this.http.post<any>(this.apiUrl, payload).pipe(
      tap((res) => {
        const formatted: Transaction = {
          id: res.id,
          title: res.title || payload.title,
          categoryName: res.categoryName || transaction.categoryName || 'General',
          type: res.type || payload.type,
          amount: res.type === 'EXPENSE' ? -Math.abs(Number(res.amount)) : Math.abs(Number(res.amount)),
          transactionDate: res.transactionDate || payload.transactionDate,
          description: res.description || payload.description,
          paymentMethod: res.paymentMethod || payload.paymentMethod
        };
        const current = [...this.transactionsSubject.value];
        current.unshift(formatted);
        this.saveToStorage(current);
      }),
      catchError((err) => {
        console.error('Backend transaction save failed:', err);
        const current = [...this.transactionsSubject.value];
        const localTx: Transaction = {
          id: transaction.id || Date.now(),
          title: transaction.title,
          categoryName: transaction.categoryName || 'General',
          type: transaction.type,
          amount: transaction.type === 'EXPENSE' ? -Math.abs(transaction.amount) : Math.abs(transaction.amount),
          transactionDate: transaction.transactionDate || new Date().toISOString().substring(0, 10),
          description: transaction.description || '',
          paymentMethod: transaction.paymentMethod || 'CREDIT_CARD'
        };
        current.unshift(localTx);
        this.saveToStorage(current);
        return of(localTx);
      })
    );
  }

  update(id: number, transaction: any): Observable<Transaction> {
    const payload = {
      title: transaction.title,
      amount: Math.abs(Number(transaction.amount)),
      type: transaction.type,
      transactionDate: transaction.transactionDate,
      description: transaction.description || '',
      paymentMethod: this.mapPaymentMethod(transaction.paymentMethod),
      categoryId: Number(transaction.categoryId)
    };

    return this.http.put<any>(`${this.apiUrl}/${id}`, payload).pipe(
      tap((res) => {
        const formatted: Transaction = {
          id: res.id || id,
          title: res.title || payload.title,
          categoryName: res.categoryName || transaction.categoryName || 'General',
          type: res.type || payload.type,
          amount: res.type === 'EXPENSE' ? -Math.abs(Number(res.amount)) : Math.abs(Number(res.amount)),
          transactionDate: res.transactionDate || payload.transactionDate,
          description: res.description || payload.description,
          paymentMethod: res.paymentMethod || payload.paymentMethod
        };
        const current = [...this.transactionsSubject.value];
        const idx = current.findIndex(t => t.id === id);
        if (idx !== -1) {
          current[idx] = formatted;
          this.saveToStorage(current);
        }
      }),
      catchError((err) => {
        console.error('Backend transaction update failed:', err);
        const current = [...this.transactionsSubject.value];
        const idx = current.findIndex(t => t.id === id);
        if (idx !== -1) {
          current[idx] = {
            ...current[idx],
            ...transaction,
            amount: transaction.type === 'EXPENSE' ? -Math.abs(transaction.amount) : Math.abs(transaction.amount)
          };
          this.saveToStorage(current);
        }
        return of(transaction as Transaction);
      })
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        const filtered = this.transactionsSubject.value.filter(t => t.id !== id);
        this.saveToStorage(filtered);
      }),
      catchError(() => {
        const filtered = this.transactionsSubject.value.filter(t => t.id !== id);
        this.saveToStorage(filtered);
        return of(undefined);
      })
    );
  }

  getCurrentTransactions(): Transaction[] {
    return this.transactionsSubject.value;
  }
}
