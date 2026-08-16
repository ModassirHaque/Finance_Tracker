import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, map } from 'rxjs';

import { environment } from './../../environments/environment';
import { LoginRequest } from '../../models/login-request';
import { LoginResponse } from '../../models/login-response';
import { RegisterRequest } from '../../models/register-request';
import { RegisterResponse } from '../../models/register-response';

export interface UserDetails {
  id: number;
  fullName: string;
  email: string;
  avatarUrl?: string;
  phone?: string;
  location?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/auth`;

  private userSubject = new BehaviorSubject<UserDetails | null>(this.getUserFromStorage());
  public user$ = this.userSubject.asObservable();
  public isLoggedIn$ = this.userSubject.pipe(
    map(user => !!user && !!this.getToken())
  );

  private getUserFromStorage(): UserDetails | null {
    const data = localStorage.getItem('user');
    if (!data) return null;
    try {
      return JSON.parse(data) as UserDetails;
    } catch {
      return null;
    }
  }

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, request);
  }

  register(request: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.apiUrl}/register`, request);
  }

  saveUserSession(response: LoginResponse): void {
    if (response.token) {
      localStorage.setItem('token', response.token);
    }
    const current = this.getUser();
    const user: UserDetails = {
      id: response.id,
      fullName: response.fullName,
      email: response.email,
      avatarUrl: current?.avatarUrl
    };
    this.saveUser(user);
  }

  saveToken(token: string): void {
    localStorage.setItem('token', token);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  saveUser(user: UserDetails): void {
    localStorage.setItem('user', JSON.stringify(user));
    this.userSubject.next(user);
  }

  getUser(): UserDetails | null {
    return this.userSubject.value;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    localStorage.clear();
    this.userSubject.next(null);
  }
}
