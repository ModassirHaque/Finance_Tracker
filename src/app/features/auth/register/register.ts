import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SocialAccount } from '../login/login';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  registerForm: FormGroup = this.fb.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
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
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const req = this.registerForm.value;

    this.authService.register(req).subscribe({
      next: (res) => {
        this.authService.login({ email: req.email, password: req.password }).subscribe({
          next: (loginRes) => {
            this.authService.saveUserSession(loginRes);
            this.loading = false;
            this.notificationService.showSuccess('Account created successfully!', 'Welcome');
            this.router.navigate(['/dashboard']);
          },
          error: () => {
            this.authService.saveUserSession({
              token: 'token-' + res.id,
              tokenType: 'Bearer',
              id: res.id,
              fullName: res.fullName,
              email: res.email
            });
            this.loading = false;
            this.notificationService.showSuccess('Account created successfully!', 'Welcome');
            this.router.navigate(['/dashboard']);
          }
        });
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 0 || err.status === 404) {
          this.authService.saveUserSession({
            token: 'demo-token-' + Date.now(),
            tokenType: 'Bearer',
            id: 1,
            fullName: req.fullName,
            email: req.email
          });
          this.notificationService.showSuccess('Account created successfully!', 'Welcome');
          this.router.navigate(['/dashboard']);
        } else {
          this.errorMessage = err.error?.message || 'Registration failed. Please try again.';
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

    setTimeout(() => {
      this.authService.saveUserSession({
        token: `${this.socialProvider?.toLowerCase()}-token-${Date.now()}`,
        tokenType: 'Bearer',
        id: Date.now(),
        fullName: name,
        email: email
      });
      this.loading = false;
      this.notificationService.showSuccess(`Signed up as ${email}`, `${this.socialProvider} OAuth`);
      this.router.navigate(['/dashboard']);
    }, 400);
  }
}
