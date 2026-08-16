import { Component, OnInit, OnDestroy, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService, UserDetails } from '../../core/services/auth.service';
import { GlobalSearch } from '../global-search/global-search';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, GlobalSearch],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private userSub!: Subscription;

  @ViewChild('globalSearchModal') globalSearchModal!: GlobalSearch;

  currentUser: UserDetails | null = null;
  userInitials: string = 'JD';
  unreadNotifications: number = 3;

  ngOnInit(): void {
    this.userSub = this.authService.user$.subscribe(user => {
      if (user) {
        this.currentUser = user;
      } else {
        this.currentUser = {
          id: 1,
          fullName: 'John Doe',
          email: 'john.doe@example.com'
        };
      }
      this.updateInitials();
    });
  }

  ngOnDestroy(): void {
    if (this.userSub) {
      this.userSub.unsubscribe();
    }
  }

  toggleMobileSidebar(): void {
    document.body.classList.toggle('sidebar-open');
  }

  openSearch(): void {
    if (this.globalSearchModal) {
      this.globalSearchModal.open();
    }
  }

  clearNotifications(): void {
    this.unreadNotifications = 0;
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
