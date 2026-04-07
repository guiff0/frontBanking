import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule } from '@angular/router';
import { ToastrModule } from 'ngx-toastr';
import { AuthService } from './core/services/auth.service';
import { NavbarComponent } from './components/navbar/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterModule,
    ToastrModule,
    NavbarComponent
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  private authService = inject(AuthService);
  
  title = 'Core Banking Application';
  isAuthenticated = signal(false);
  currentYear = new Date().getFullYear();

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.isAuthenticated.set(!!user);
    });
  }
}