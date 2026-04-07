import { Component, inject, signal, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastrService } from 'ngx-toastr';
import { Account } from '../../models/account.model';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastr = inject(ToastrService);
  
  currentUser = this.authService.currentUser;
  isMenuCollapsed = signal(true);
  isDarkMode = signal(false);
  showUserMenu = signal(false);
  
  // Store user data safely
  userFullName: string = '';
  userBalance: number = 0;
  userAccountId: number = 0;

  ngOnInit() {
    // Subscribe to user changes
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.userFullName = user.fullName || '';
        this.userBalance = user.balance || 0;
        this.userAccountId = user.accountId || 0;
      } else {
        this.userFullName = '';
        this.userBalance = 0;
        this.userAccountId = 0;
      }
    });

    // Load theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') { 
      this.isDarkMode.set(true); 
      document.body.classList.add('dark-mode'); 
    }
  }

  // Safe method to get user's first name
  getUserFirstName(): string {
    if (!this.userFullName) {
      return 'User';
    }
    const firstName = this.userFullName.split(' ')[0];
    return firstName || 'User';
  }

  // Safe method to get user initials
  getUserInitials(): string {
    if (!this.userFullName) {
      return 'U';
    }
    const nameParts = this.userFullName.split(' ');
    if (nameParts.length === 1) {
      return nameParts[0].charAt(0).toUpperCase();
    }
    const initials = nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0);
    return initials.toUpperCase();
  }

  // Safe method to get formatted balance
  getFormattedBalance(): string {
    return new Intl.NumberFormat('en-IN', { 
      style: 'currency', 
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(this.userBalance);
  }

  logout(): void { 
    this.authService.logout(); 
    this.toastr.success('Logged out successfully', 'Goodbye!'); 
  }
  
  toggleDarkMode(): void { 
    this.isDarkMode.update(v => !v); 
    if (this.isDarkMode()) { 
      document.body.classList.add('dark-mode'); 
      localStorage.setItem('theme', 'dark'); 
    } else { 
      document.body.classList.remove('dark-mode'); 
      localStorage.setItem('theme', 'light'); 
    } 
  }
  
  @HostListener('document:click', ['$event']) 
  clickOutside(event: Event): void { 
    const target = event.target as HTMLElement; 
    if (!target.closest('.user-menu-container')) {
      this.showUserMenu.set(false); 
    }
  }
}