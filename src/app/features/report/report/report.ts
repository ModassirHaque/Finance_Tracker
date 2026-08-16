import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Navbar } from '../../../shared/navbar/navbar';
import { Sidebar } from '../../../shared/sidebar/sidebar';
import { TransactionService } from '../../../core/services/transaction';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

export interface ReportItem {
  id: number;
  title: string;
  date: string;
  type: string; // 'PDF Report' | 'CSV Data' | 'HTML Statement'
  size: string;
}

@Component({
  selector: 'app-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Navbar, Sidebar],
  templateUrl: './report.html',
  styleUrl: './report.css'
})
export class Report implements OnInit {
  Math = Math;
  private fb = inject(FormBuilder);
  private transactionService = inject(TransactionService);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);

  reports: ReportItem[] = [
    { id: 1, title: 'Monthly Expense Statement', date: 'July 2026', type: 'CSV Data', size: '1.2 MB' },
    { id: 2, title: 'Category Breakdown Analysis', date: 'Q3 2026', type: 'CSV Data', size: '480 KB' },
    { id: 3, title: 'Annual Financial Summary', date: 'Year 2026', type: 'HTML Statement', size: '2.5 MB' }
  ];

  showModal: boolean = false;
  showPreviewModal: boolean = false;
  downloadingId: number | null = null;

  selectedReportPreview: ReportItem | null = null;
  previewTransactions: any[] = [];
  previewMetrics = {
    income: 0,
    expense: 0,
    balance: 0,
    count: 0
  };

  reportForm: FormGroup = this.fb.group({
    title: ['Monthly Statement', Validators.required],
    period: ['July 2026', Validators.required],
    format: ['CSV Data', Validators.required]
  });

  ngOnInit(): void {}

  openModal(): void {
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  viewReport(rep: ReportItem): void {
    this.selectedReportPreview = rep;
    const txs = this.transactionService.getCurrentTransactions() || [];
    this.previewTransactions = txs;

    let inc = 0;
    let exp = 0;
    txs.forEach(t => {
      const amt = Math.abs(Number(t.amount) || 0);
      if (t.type === 'INCOME' || Number(t.amount) > 0) {
        inc += amt;
      } else {
        exp += amt;
      }
    });

    this.previewMetrics = {
      income: inc,
      expense: exp,
      balance: inc - exp,
      count: txs.length
    };

    this.showPreviewModal = true;
    this.notificationService.showInfo(`Viewing report: ${rep.title}`, 'Report Preview');
  }

  closePreviewModal(): void {
    this.showPreviewModal = false;
    this.selectedReportPreview = null;
  }

  printReport(): void {
    window.print();
  }

  generateAndDownloadReport(): void {
    if (this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }
    const val = this.reportForm.value;
    const newRep: ReportItem = {
      id: Date.now(),
      title: val.title,
      date: val.period,
      type: val.format,
      size: '1.5 MB'
    };
    this.reports.unshift(newRep);
    this.closeModal();
    this.downloadReport(newRep);
  }

  downloadReport(rep: ReportItem): void {
    this.downloadingId = rep.id;
    const txs = this.transactionService.getCurrentTransactions();
    const user = this.authService.getUser();
    const userName = user?.fullName || 'John Doe';

    setTimeout(() => {
      this.downloadingId = null;

      if (rep.type.includes('CSV')) {
        this.downloadCSV(rep.title, txs);
      } else {
        this.downloadHTMLStatement(rep.title, userName, txs);
      }
      this.notificationService.showSuccess(`Downloaded report: ${rep.title}`, 'Success');
    }, 400);
  }

  private downloadCSV(title: string, txs: any[]): void {
    const headers = ['ID', 'Title / Merchant', 'Category', 'Type', 'Amount (INR)', 'Date', 'Payment Method', 'Description'];
    const rows = txs.map(t => [
      t.id || '',
      `"${(t.title || '').replace(/"/g, '""')}"`,
      `"${(t.categoryName || '').replace(/"/g, '""')}"`,
      t.type || 'EXPENSE',
      t.amount || 0,
      `"${t.transactionDate || ''}"`,
      `"${t.paymentMethod || 'Card'}"`,
      `"${(t.description || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${title.replace(/\s+/g, '_')}_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  private downloadHTMLStatement(title: string, userName: string, txs: any[]): void {
    let incTotal = 0;
    let expTotal = 0;
    txs.forEach(t => {
      const amt = Math.abs(Number(t.amount) || 0);
      if (t.type === 'INCOME' || Number(t.amount) > 0) incTotal += amt;
      else expTotal += amt;
    });

    const rowsHtml = txs.map(t => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0;">${t.transactionDate || ''}</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; font-weight: bold;">${t.title || 'Transaction'}</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0;">${t.categoryName || 'General'}</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0;">${t.type || 'EXPENSE'}</td>
        <td style="padding: 10px; border-bottom: 1px solid #E2E8F0; text-align: right; font-weight: bold; color: ${t.type === 'INCOME' ? '#10B981' : '#EF4444'};">
          ${t.type === 'INCOME' ? '+' : ''}₹ ${Math.abs(t.amount).toFixed(2)}
        </td>
      </tr>
    `).join('');

    const htmlDoc = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${title} - Smart Finance Tracker</title>
        <style>
          body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #0F172A; margin: 40px; background: #FFFFFF; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #4F46E5; padding-bottom: 20px; margin-bottom: 30px; }
          .brand { font-size: 24px; font-weight: bold; color: #4F46E5; }
          .stats { display: flex; gap: 20px; margin-bottom: 30px; }
          .stat-box { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 15px 20px; border-radius: 8px; flex: 1; }
          .stat-title { font-size: 12px; color: #64748B; font-weight: bold; text-transform: uppercase; }
          .stat-val { font-size: 20px; font-weight: bold; margin-top: 5px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #F1F5F9; color: #475569; padding: 12px 10px; text-align: left; font-size: 12px; text-transform: uppercase; border-bottom: 2px solid #CBD5E1; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">Smart Finance Tracker</div>
            <div style="font-size: 14px; color: #64748B;">Official Financial Report & Statement</div>
          </div>
          <div style="text-align: right; font-size: 13px;">
            <div><strong>User:</strong> ${userName}</div>
            <div><strong>Generated:</strong> ${new Date().toLocaleDateString()}</div>
          </div>
        </div>

        <h3>${title}</h3>

        <div class="stats">
          <div class="stat-box">
            <div class="stat-title">Total Income</div>
            <div class="stat-val" style="color: #10B981;">₹ ${incTotal.toFixed(2)}</div>
          </div>
          <div class="stat-box">
            <div class="stat-title">Total Expense</div>
            <div class="stat-val" style="color: #EF4444;">₹ ${expTotal.toFixed(2)}</div>
          </div>
          <div class="stat-box">
            <div class="stat-title">Net Balance</div>
            <div class="stat-val" style="color: #4F46E5;">₹ ${(incTotal - expTotal).toFixed(2)}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Merchant / Title</th>
              <th>Category</th>
              <th>Type</th>
              <th style="text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${title.replace(/\s+/g, '_')}_Statement.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
