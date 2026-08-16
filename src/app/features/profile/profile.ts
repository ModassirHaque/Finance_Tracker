import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Navbar } from '../../shared/navbar/navbar';
import { Sidebar } from '../../shared/sidebar/sidebar';
import { AuthService, UserDetails } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Navbar, Sidebar],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  activeTab: string = 'profile';
  currentUser: UserDetails | null = null;
  userInitials: string = 'JD';
  avatarUrl: string | null = null;

  profileForm: FormGroup = this.fb.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: ['+91 98765 43210'],
    location: ['New Delhi, India']
  });

  savedSuccess: boolean = false;

  ngOnInit(): void {
    this.currentUser = this.authService.getUser();
    if (!this.currentUser) {
      this.currentUser = {
        id: 1,
        fullName: 'John Doe',
        email: 'john.doe@example.com'
      };
    }

    this.avatarUrl = this.currentUser.avatarUrl || null;

    this.profileForm.patchValue({
      fullName: this.currentUser.fullName,
      email: this.currentUser.email,
      phone: this.currentUser.phone || '+91 98765 43210',
      location: this.currentUser.location || 'New Delhi, India'
    });

    this.updateInitials();
  }

  setTab(tab: string): void {
    this.activeTab = tab;
  }

  onFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.avatarUrl = e.target.result;
        if (this.currentUser) {
          const updated: UserDetails = {
            ...this.currentUser,
            avatarUrl: this.avatarUrl || undefined
          };
          this.authService.saveUser(updated);
          this.currentUser = updated;
        }
      };
      reader.readAsDataURL(file);
    }
  }

  removeAvatar(): void {
    this.avatarUrl = null;
    if (this.currentUser) {
      const updated: UserDetails = {
        ...this.currentUser,
        avatarUrl: undefined
      };
      this.authService.saveUser(updated);
      this.currentUser = updated;
    }
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    const val = this.profileForm.value;
    const updatedUser: UserDetails = {
      id: this.currentUser?.id || 1,
      fullName: val.fullName,
      email: val.email,
      avatarUrl: this.avatarUrl || undefined,
      phone: val.phone,
      location: val.location
    };
    this.authService.saveUser(updatedUser);
    this.currentUser = updatedUser;
    this.updateInitials();

    this.savedSuccess = true;
    setTimeout(() => {
      this.savedSuccess = false;
    }, 3000);
  }

  private updateInitials(): void {
    if (this.currentUser?.fullName) {
      const parts = this.currentUser.fullName.trim().split(' ');
      this.userInitials = parts.length > 1
        ? (parts[0][0] + parts[1][0]).toUpperCase()
        : parts[0].substring(0, 2).toUpperCase();
    } else {
      this.userInitials = 'JD';
    }
  }
}
