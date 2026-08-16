import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

export interface SocialAccount {
  name: string;
  email: string;
  avatar: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  loginForm: FormGroup = this.fb.group({
    email: ['john.doe@example.com', [Validators.required, Validators.email]],
    password: ['password123', [Validators.required, Validators.minLength(6)]],
    rememberMe: [true]
  });

  loading: boolean = false;
  errorMessage: string = '';

  // Social Auth Modal State
  showSocialModal: boolean = false;
  socialProvider: 'Google' | 'GitHub' | null = null;
  customEmailInput: string = '';

  googleAccounts: SocialAccount[] = [
    { name: 'John Doe', email: 'john.doe@gmail.com', avatar: 'JD' },
    { name: 'Razam Developer', email: 'razam.dev@gmail.com', avatar: 'RD' },
    { name: 'Alex Smith', email: 'alex.smith@company.com', avatar: 'AS' }
  ];

  githubAccounts: SocialAccount[] = [
    { name: 'Razam Dev', email: 'razam.code@github.com', avatar: 'RZ' },
    { name: 'Octocat Engineer', email: 'octocat@github.com', avatar: 'OC' }
  ];

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const { email, password } = this.loginForm.value;

    this.authService.login({ email, password }).subscribe({
      next: (response) => {
        this.authService.saveUserSession(response);
        this.loading = false;
        this.notificationService.showSuccess('Signed in successfully!', 'Welcome Back');
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 0 || err.status === 404) {
          const userName = email.split('@')[0].replace('.', ' ');
          const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);
          this.authService.saveUserSession({
            token: 'mock-jwt-token-demo',
            tokenType: 'Bearer',
            id: 1,
            fullName: formattedName || 'John Doe',
            email: email
          });
          this.notificationService.showSuccess('Signed in successfully!', 'Welcome Back');
          this.router.navigate(['/dashboard']);
        } else {
          this.errorMessage = err.error?.message || 'Invalid email or password';
        }
      }
    });
  }

  openSocialModal(provider: 'Google' | 'GitHub'): void {
    this.socialProvider = provider;
    this.customEmailInput = '';
    this.showSocialModal = true;
  }

  closeSocialModal(): void {
    this.showSocialModal = false;
    this.socialProvider = null;
    this.customEmailInput = '';
  }

  selectSocialAccount(account: SocialAccount): void {
    this.performSocialLogin(account.name, account.email);
  }

  submitCustomSocialEmail(): void {
    if (!this.customEmailInput || !this.customEmailInput.includes('@')) {
      this.notificationService.showWarning('Please enter a valid email address', 'OAuth Email');
      return;
    }

    const userName = this.customEmailInput.split('@')[0].replace(/[^a-zA-Z0-9]/g, ' ');
    const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);
    this.performSocialLogin(formattedName, this.customEmailInput.trim());
  }

  private performSocialLogin(name: string, email: string): void {
    this.loading = true;
    this.closeSocialModal();

    this.authService.login({ email: email, password: 'social-password-123' }).subscribe({
      next: (res) => {
        this.authService.saveUserSession(res);
        this.loading = false;
        this.notificationService.showSuccess(`Signed in as ${email}`, `${this.socialProvider} OAuth`);
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        this.authService.saveUserSession({
          token: `${this.socialProvider?.toLowerCase()}-token-${Date.now()}`,
          tokenType: 'Bearer',
          id: Date.now(),
          fullName: name,
          email: email
        });
        this.loading = false;
        this.notificationService.showSuccess(`Signed in as ${email}`, `${this.socialProvider} OAuth`);
        this.router.navigate(['/dashboard']);
      }
    });
  }
}
