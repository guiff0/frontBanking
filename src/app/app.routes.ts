import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

// Use direct imports instead of lazy loading for now
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { SendMoneyComponent } from './components/send-money/send-money.component';
import { TransactionHistoryComponent } from './components/transaction-history/transaction-history.component';
import { BeneficiariesComponent } from './components/beneficiaries/beneficiaries.component';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'send-money', component: SendMoneyComponent, canActivate: [AuthGuard] },
  { path: 'transactions', component: TransactionHistoryComponent, canActivate: [AuthGuard] },
  { path: 'beneficiaries', component: BeneficiariesComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '/dashboard' }
];