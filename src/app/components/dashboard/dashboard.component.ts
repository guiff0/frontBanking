import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions, ChartType } from 'chart.js';
import { TransactionService } from '../../core/services/transaction.service';
import { AuthService } from '../../core/services/auth.service';
import { Transaction } from '../../models/transaction.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, BaseChartDirective],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private authService = inject(AuthService);
  
  transactions = signal<Transaction[]>([]);
  loading = signal(true);
  
  currentUser = this.authService.currentUser;
  
  totalSent = computed(() => 
    this.transactions().filter(t => t.fromAccountId === this.currentUser()?.accountId)
      .reduce((sum, t) => sum + t.transferAmount, 0)
  );
  
  totalReceived = computed(() =>
    this.transactions().filter(t => t.toAccountId === this.currentUser()?.accountId)
      .reduce((sum, t) => sum + t.transferAmount, 0)
  );
  
  recentTransactions = computed(() => this.transactions().slice(-5).reverse());
  
  // Fix: Proper ChartData format for doughnut chart
  public doughnutChartLabels: string[] = ['Sent', 'Received'];
  public doughnutChartData = computed<ChartData<'doughnut'>>(() => ({
    labels: this.doughnutChartLabels,
    datasets: [{ 
      data: [this.totalSent(), this.totalReceived()], 
      backgroundColor: ['#dc3545', '#28a745'],
      borderWidth: 0
    }]
  }));
  public doughnutChartType: ChartType = 'doughnut';
  public doughnutChartOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: { 
        callbacks: { 
          label: (context) => `${context.label}: ₹${context.raw}` 
        }
      }
    }
  };
  
  // Line chart data - proper format
  public lineChartData = computed<ChartData<'line'>>(() => ({
    labels: this.getLast7Days().map(d => d.toLocaleDateString()),
    datasets: [{
      label: 'Daily Spending',
      data: this.getLast7DaysAmounts(),
      borderColor: '#007bff',
      backgroundColor: 'rgba(0, 123, 255, 0.1)',
      fill: true,
      tension: 0.4
    }]
  }));
  
  public lineChartOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: { 
        callbacks: { 
          label: (context) => `₹${context.raw}` 
        }
      }
    },
    scales: { 
      y: { 
        beginAtZero: true, 
        ticks: { 
          callback: (value) => `₹${value}` 
        } 
      } 
    }
  };
  public lineChartType: ChartType = 'line';

  ngOnInit() { 
    this.loadData(); 
  }

  loadData() {
    const currentUser = this.currentUser();
    if (currentUser) {
      this.transactionService.getAllTransactions(currentUser.accountId).subscribe({
        next: (data) => {
          this.transactions.set(data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
    }
  }

  getLast7Days(): Date[] {
    const dates: Date[] = [];
    for (let i = 6; i >= 0; i--) { 
      const d = new Date(); 
      d.setDate(d.getDate() - i); 
      dates.push(d); 
    }
    return dates;
  }

  getLast7DaysAmounts(): number[] {
    const currentUser = this.currentUser();
    return this.getLast7Days().map(day => 
      this.transactions().filter(t => 
        t.fromAccountId === currentUser?.accountId && 
        new Date(t.dateCreated).toDateString() === day.toDateString()
      ).reduce((sum, t) => sum + t.transferAmount, 0)
    );
  }
}