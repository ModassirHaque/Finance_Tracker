import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BotService } from '../../core/services/bot.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css'
})
export class Sidebar {
  private authService = inject(AuthService);
  public botService = inject(BotService);
  private router = inject(Router);

  navItems = [
    { label: 'Dashboard', route: '/dashboard', icon: 'bi-grid-1x2-fill' },
    { label: 'Transactions', route: '/transactions', icon: 'bi-arrow-left-right' },
    { label: 'Budgets', route: '/budgets', icon: 'bi-pie-chart-fill' },
    { label: 'Analytics', route: '/analytics', icon: 'bi-graph-up-arrow' },
    { label: 'Goals', route: '/goals', icon: 'bi-trophy-fill' },
    { label: 'Reports', route: '/reports', icon: 'bi-file-earmark-bar-graph-fill' },
    { label: 'Categories', route: '/categories', icon: 'bi-tags-fill' },
    { label: 'Profile', route: '/profile', icon: 'bi-person-fill' }
  ];

  closeMobileSidebar(): void {
    document.body.classList.remove('sidebar-open');
  }

  openBot(): void {
    this.closeMobileSidebar();
    this.botService.openChat();
  }

  logout(): void {
    this.closeMobileSidebar();
    this.botService.closeChat();
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
