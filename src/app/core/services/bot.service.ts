import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { TransactionService } from './transaction';
import { BudgetService } from './budget';
import { DashboardService } from './dashboard';
import { AuthService } from './auth.service';

export interface BotMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: Date;
  suggestions?: string[];
  actionButtons?: { label: string; route: string; icon?: string }[];
  cardData?: {
    title: string;
    metrics?: { label: string; value: string; color?: string }[];
    bullets?: string[];
  };
}

export interface BudgetCategoryItem {
  categoryName: string;
  spentAmount: number;
  limitAmount: number;
}

@Injectable({
  providedIn: 'root'
})
export class BotService {
  private transactionService = inject(TransactionService);
  private budgetService = inject(BudgetService);
  private dashboardService = inject(DashboardService);
  private authService = inject(AuthService);

  private isOpenSubject = new BehaviorSubject<boolean>(false);
  public isOpen$ = this.isOpenSubject.asObservable();

  private isThinkingSubject = new BehaviorSubject<boolean>(false);
  public isThinking$ = this.isThinkingSubject.asObservable();

  private messagesSubject = new BehaviorSubject<BotMessage[]>([]);
  public messages$ = this.messagesSubject.asObservable();

  private unreadCountSubject = new BehaviorSubject<number>(1);
  public unreadCount$ = this.unreadCountSubject.asObservable();

  constructor() {
    this.authService.user$.subscribe(user => {
      if (!user) {
        this.closeChat();
        this.clearChat();
      } else {
        this.initWelcomeMessage();
      }
    });
  }

  public toggleChat(): void {
    const nextState = !this.isOpenSubject.value;
    this.isOpenSubject.next(nextState);
    if (nextState) {
      this.unreadCountSubject.next(0);
    }
  }

  public openChat(): void {
    this.isOpenSubject.next(true);
    this.unreadCountSubject.next(0);
  }

  public closeChat(): void {
    this.isOpenSubject.next(false);
  }

  public clearChat(): void {
    this.initWelcomeMessage();
  }

  private initWelcomeMessage(): void {
    const user = this.authService.getUser();
    const name = user?.fullName ? user.fullName.split(' ')[0] : 'there';
    
    const welcomeMsg: BotMessage = {
      id: this.generateId(),
      sender: 'bot',
      text: `Hello ${name}! 👋 I'm **Finny**, your smart financial AI assistant. How can I help you manage your money today?`,
      timestamp: new Date(),
      suggestions: [
        '💰 What is my total balance?',
        '📊 Spending by category',
        '⚠️ Any budget warnings?',
        '💡 Give me savings tips',
        '📝 Recent transactions'
      ]
    };
    this.messagesSubject.next([welcomeMsg]);
  }

  public sendMessage(userQuery: string): void {
    const trimmed = userQuery.trim();
    if (!trimmed) return;

    // Add user message
    const userMsg: BotMessage = {
      id: this.generateId(),
      sender: 'user',
      text: trimmed,
      timestamp: new Date()
    };

    const currentMsgs = this.messagesSubject.value;
    this.messagesSubject.next([...currentMsgs, userMsg]);
    this.isThinkingSubject.next(true);

    // Simulate bot thinking delay
    setTimeout(() => {
      const response = this.generateBotResponse(trimmed);
      this.messagesSubject.next([...this.messagesSubject.value, response]);
      this.isThinkingSubject.next(false);
    }, 600);
  }

  private generateBotResponse(query: string): BotMessage {
    const q = query.toLowerCase();
    const transactions = this.transactionService.getCurrentTransactions() || [];

    // Default budgets list for intelligence checks
    const defaultBudgets: BudgetCategoryItem[] = [
      { categoryName: 'Food & Dining', spentAmount: 8500, limitAmount: 10000 },
      { categoryName: 'Shopping', spentAmount: 4500, limitAmount: 5000 },
      { categoryName: 'Transport', spentAmount: 3000, limitAmount: 5000 },
      { categoryName: 'Bills & Utilities', spentAmount: 4500, limitAmount: 5000 },
      { categoryName: 'Entertainment', spentAmount: 1500, limitAmount: 3000 }
    ];

    // Calculate metrics
    let totalIncome = 0;
    let totalExpense = 0;
    const categoryTotals: { [key: string]: number } = {};

    transactions.forEach(t => {
      const amt = Math.abs(Number(t.amount) || 0);
      if (t.type === 'INCOME' || Number(t.amount) > 0) {
        totalIncome += amt;
      } else {
        totalExpense += amt;
        const cat = t.categoryName || 'General';
        categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
      }
    });

    const netBalance = totalIncome - totalExpense;

    // 1. Balance / Net worth queries
    if (q.includes('balance') || q.includes('total balance') || q.includes('net worth') || q.includes('how much money')) {
      return {
        id: this.generateId(),
        sender: 'bot',
        text: `Here is your current financial summary based on live transactions:`,
        timestamp: new Date(),
        cardData: {
          title: '💰 Financial Overview',
          metrics: [
            { label: 'Total Balance', value: `₹ ${netBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, color: netBalance >= 0 ? '#10B981' : '#EF4444' },
            { label: 'Total Income', value: `₹ ${totalIncome.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, color: '#10B981' },
            { label: 'Total Expenses', value: `₹ ${totalExpense.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, color: '#EF4444' }
          ]
        },
        actionButtons: [
          { label: 'View Dashboard', route: '/dashboard', icon: 'bi-grid-1x2-fill' },
          { label: 'View Analytics', route: '/analytics', icon: 'bi-graph-up-arrow' }
        ],
        suggestions: ['📊 Spending by category', '⚠️ Any budget warnings?', '💡 Savings tips']
      };
    }

    // 2. Spending breakdown / category query
    if (q.includes('spend') || q.includes('spending') || q.includes('category') || q.includes('food') || q.includes('shopping') || q.includes('bill') || q.includes('transport')) {
      const catEntries = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
      
      let specificCat = '';
      if (q.includes('food') || q.includes('dining')) specificCat = 'Food & Dining';
      else if (q.includes('shop') || q.includes('shopping')) specificCat = 'Shopping';
      else if (q.includes('bill') || q.includes('utilit')) specificCat = 'Bills & Utilities';
      else if (q.includes('transport') || q.includes('travel')) specificCat = 'Transport';

      if (specificCat) {
        const amt = categoryTotals[specificCat] || 0;
        return {
          id: this.generateId(),
          sender: 'bot',
          text: `You have spent **₹ ${amt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}** on **${specificCat}** across your recorded transactions.`,
          timestamp: new Date(),
          actionButtons: [
            { label: 'Filter Transactions', route: '/transactions', icon: 'bi-arrow-left-right' }
          ],
          suggestions: ['📊 All Category Breakdown', '💰 Check total balance']
        };
      }

      const topBullets = catEntries.slice(0, 5).map(([cat, amt]) => {
        const pct = totalExpense > 0 ? ((amt / totalExpense) * 100).toFixed(1) : '0';
        return `**${cat}**: ₹ ${amt.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (${pct}%)`;
      });

      return {
        id: this.generateId(),
        sender: 'bot',
        text: `Here is your top spending breakdown by category:`,
        timestamp: new Date(),
        cardData: {
          title: '📊 Expense Breakdown',
          bullets: topBullets.length > 0 ? topBullets : ['No expenses recorded yet.']
        },
        actionButtons: [
          { label: 'Full Categories', route: '/categories', icon: 'bi-tags-fill' },
          { label: 'View Reports', route: '/reports', icon: 'bi-file-earmark-bar-graph-fill' }
        ],
        suggestions: ['⚠️ Check budget limits', '💡 How to cut expenses?']
      };
    }

    // 3. Budget queries
    if (q.includes('budget') || q.includes('limit') || q.includes('warning') || q.includes('exceed')) {
      const overBudgets = defaultBudgets.filter((b: BudgetCategoryItem) => b.spentAmount > b.limitAmount);
      const nearBudgets = defaultBudgets.filter((b: BudgetCategoryItem) => b.spentAmount <= b.limitAmount && (b.spentAmount / (b.limitAmount || 1)) >= 0.8);

      let statusText = 'Your budget performance looks healthy! 🎉';
      if (overBudgets.length > 0) {
        statusText = `⚠️ Warning! You have **${overBudgets.length}** budget(s) that exceeded their allocated limit!`;
      } else if (nearBudgets.length > 0) {
        statusText = `⚡ Caution: **${nearBudgets.length}** budget(s) are near their 80% spending threshold.`;
      }

      const budgetBullets = defaultBudgets.map((b: BudgetCategoryItem) => {
        const pct = Math.round((b.spentAmount / (b.limitAmount || 1)) * 100);
        const icon = pct > 100 ? '🔴' : pct >= 80 ? '🟡' : '🟢';
        return `${icon} **${b.categoryName}**: ₹ ${b.spentAmount.toLocaleString()} / ₹ ${b.limitAmount.toLocaleString()} (${pct}%)`;
      });

      return {
        id: this.generateId(),
        sender: 'bot',
        text: statusText,
        timestamp: new Date(),
        cardData: {
          title: '🎯 Budget Status',
          bullets: budgetBullets.length > 0 ? budgetBullets : ['No active budgets set up yet.']
        },
        actionButtons: [
          { label: 'Manage Budgets', route: '/budgets', icon: 'bi-pie-chart-fill' }
        ],
        suggestions: ['💰 Show total balance', '💡 Savings tips']
      };
    }

    // 4. Savings & Tips
    if (q.includes('save') || q.includes('saving') || q.includes('tip') || q.includes('advice') || q.includes('goal')) {
      const savingsRate = totalIncome > 0 ? (((totalIncome - totalExpense) / totalIncome) * 100).toFixed(1) : '0';
      
      return {
        id: this.generateId(),
        sender: 'bot',
        text: `💡 **Personalized Financial Tips for You:**`,
        timestamp: new Date(),
        cardData: {
          title: '✨ Financial Health Insights',
          metrics: [
            { label: 'Current Savings Rate', value: `${savingsRate}%`, color: Number(savingsRate) >= 20 ? '#10B981' : '#F59E0B' }
          ],
          bullets: [
            '🎯 **50/30/20 Rule**: Aim to allocate 50% to needs, 30% to wants, and 20% to savings.',
            '⚡ **Cut Unnecessary Subscriptions**: Check recurring bills under Bills & Utilities.',
            '🏆 **Set Up Target Goals**: Use our Goals manager to save for emergency funds & big purchases.'
          ]
        },
        actionButtons: [
          { label: 'Track Goals', route: '/goals', icon: 'bi-trophy-fill' }
        ],
        suggestions: ['💰 What is my total balance?', '📊 Spending by category']
      };
    }

    // 5. Recent Transactions
    if (q.includes('recent') || q.includes('transaction') || q.includes('history') || q.includes('list')) {
      const recent = transactions.slice(0, 4).map(t => {
        const typeIcon = t.type === 'INCOME' ? '➕' : '➖';
        return `${typeIcon} **${t.title || t.description || 'Transaction'}**: ₹ ${Math.abs(t.amount).toLocaleString()} (${t.categoryName || 'General'})`;
      });

      return {
        id: this.generateId(),
        sender: 'bot',
        text: `Here are your most recent recorded transactions:`,
        timestamp: new Date(),
        cardData: {
          title: '📝 Recent Transactions',
          bullets: recent.length > 0 ? recent : ['No transactions recorded yet.']
        },
        actionButtons: [
          { label: 'All Transactions', route: '/transactions', icon: 'bi-arrow-left-right' }
        ],
        suggestions: ['💰 Check total balance', '⚠️ Budget status']
      };
    }

    // 6. Greetings / Hello
    if (q.includes('hi') || q.includes('hello') || q.includes('hey') || q.includes('who are you') || q.includes('help')) {
      return {
        id: this.generateId(),
        sender: 'bot',
        text: `Hi there! 👋 I'm **Finny**, your assistant for Smart Finance Tracker. I can help you analyze expenses, inspect budget safety, review net balance, and navigate the app easily.`,
        timestamp: new Date(),
        suggestions: [
          '💰 What is my total balance?',
          '📊 Spending by category',
          '⚠️ Any budget warnings?',
          '💡 Give me savings tips'
        ]
      };
    }

    // Default fallback NLP response
    return {
      id: this.generateId(),
      sender: 'bot',
      text: `I'm not completely sure about "${query}", but here are key financial actions you can ask me to perform:`,
      timestamp: new Date(),
      suggestions: [
        '💰 What is my total balance?',
        '📊 Spending by category',
        '⚠️ Any budget warnings?',
        '💡 Give me savings tips',
        '📝 Recent transactions'
      ]
    };
  }

  private generateId(): string {
    return 'msg_' + Math.random().toString(36).substring(2, 9);
  }
}
