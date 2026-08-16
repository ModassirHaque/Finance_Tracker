export interface Transaction {
  id?: number;
  title?: string;
  amount: number;
  description?: string;
  transactionDate: string;
  type: 'INCOME' | 'EXPENSE';
  categoryId?: number;
  categoryName?: string;
  paymentMethod?: string;
}
