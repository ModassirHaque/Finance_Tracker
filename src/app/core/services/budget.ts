import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface BudgetModel {
  id?: number;
  name: string;
  amount: number;
  startDate: string;
  endDate: string;
  categoryId?: number;
  categoryName?: string;
}

@Injectable({
  providedIn: 'root'
})
export class BudgetService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/budgets`;

  getAll(): Observable<BudgetModel[]> {
    return this.http.get<BudgetModel[]>(this.apiUrl);
  }

  getById(id: number): Observable<BudgetModel> {
    return this.http.get<BudgetModel>(`${this.apiUrl}/${id}`);
  }

  create(budget: BudgetModel): Observable<BudgetModel> {
    return this.http.post<BudgetModel>(this.apiUrl, budget);
  }

  update(id: number, budget: BudgetModel): Observable<BudgetModel> {
    return this.http.put<BudgetModel>(`${this.apiUrl}/${id}`, budget);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
