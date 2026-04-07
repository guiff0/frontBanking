import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions, ChartType } from 'chart.js';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { TransactionService } from '../../core/services/transaction.service';
import { AuthService } from '../../core/services/auth.service';
import { Transaction } from '../../models/transaction.model';

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, BaseChartDirective],
  templateUrl: './transaction-history.component.html',
  styleUrls: ['./transaction-history.component.scss']
})
export class TransactionHistoryComponent implements OnInit, OnDestroy {
  private transactionService = inject(TransactionService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private toastr = inject(ToastrService);
  
  transactions = signal<Transaction[]>([]);
  filteredTransactions = signal<Transaction[]>([]);
  loading = signal(false);
  
  // Make Math available in template
  Math = Math;
  
  totalSent = computed(() => 
    this.transactions().filter(t => t.fromAccountId === this.authService.currentUser()?.accountId)
      .reduce((sum, t) => sum + t.transferAmount, 0)
  );
  
  totalReceived = computed(() =>
    this.transactions().filter(t => t.toAccountId === this.authService.currentUser()?.accountId)
      .reduce((sum, t) => sum + t.transferAmount, 0)
  );
  
  filterForm: FormGroup;
  currentPage = signal(1);
  pageSize = signal(10);
  pageSizeOptions = [5, 10, 25, 50, 100];
  selectedRange = signal('last30days');
  showCustomDateRange = signal(false);
  
  // Chart configuration - renamed to match template
  public chartData = signal<ChartData<'line'>>({ datasets: [], labels: [] });
  public chartOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: { callbacks: { label: (context) => `₹${context.raw}` } }
    },
    scales: { y: { beginAtZero: true, ticks: { callback: (value) => `₹${value}` } } }
  };
  public chartType: ChartType = 'line';
  
  private destroy$ = new Subject<void>();

  constructor() {
    this.filterForm = this.fb.group({
      searchTerm: [''],
      status: ['all'],
      type: ['all'],
      minAmount: ['', [Validators.min(0)]],
      maxAmount: ['', [Validators.min(0)]],
      fromDate: [''],
      toDate: [''],
      sortBy: ['dateDesc']
    });
  }

  ngOnInit() {
    this.loadTransactions();
    this.setupFilters();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  setupFilters() {
    this.filterForm.valueChanges
      .pipe(takeUntil(this.destroy$), debounceTime(500), distinctUntilChanged())
      .subscribe(() => {
        this.currentPage.set(1);
        this.applyFilters();
      });
  }

  loadTransactions() {
    this.loading.set(true);
    const currentUser = this.authService.currentUser();
    
    if (!currentUser) {
      this.toastr.error('User not authenticated', 'Error');
      this.loading.set(false);
      return;
    }

    this.transactionService.getAllTransactions(currentUser.accountId).subscribe({
      next: (transactions) => {
        this.transactions.set(transactions);
        this.applyFilters();
        this.updateChart();
        this.loading.set(false);
      },
      error: () => {
        this.toastr.error('Failed to load transactions', 'Error');
        this.loading.set(false);
      }
    });
  }

  applyFilters() {
    let filtered = [...this.transactions()];
    const filters = this.filterForm.value;

    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(t => 
        t.description?.toLowerCase().includes(searchLower) ||
        t.reference?.toLowerCase().includes(searchLower) ||
        t.transactionId.toString().includes(searchLower)
      );
    }

    if (filters.status !== 'all') {
      filtered = filtered.filter(t => t.status === filters.status);
    }

    const currentUser = this.authService.currentUser();
    if (filters.type === 'sent') {
      filtered = filtered.filter(t => t.fromAccountId === currentUser?.accountId);
    } else if (filters.type === 'received') {
      filtered = filtered.filter(t => t.toAccountId === currentUser?.accountId);
    }

    if (filters.minAmount) {
      filtered = filtered.filter(t => t.transferAmount >= filters.minAmount);
    }
    if (filters.maxAmount) {
      filtered = filtered.filter(t => t.transferAmount <= filters.maxAmount);
    }

    filtered = this.sortTransactions(filtered, filters.sortBy);
    this.filteredTransactions.set(filtered);
  }

  sortTransactions(transactions: Transaction[], sortBy: string): Transaction[] {
    const sorted = [...transactions];
    switch (sortBy) {
      case 'dateAsc':
        return sorted.sort((a, b) => new Date(a.dateCreated).getTime() - new Date(b.dateCreated).getTime());
      case 'dateDesc':
        return sorted.sort((a, b) => new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime());
      case 'amountAsc':
        return sorted.sort((a, b) => a.transferAmount - b.transferAmount);
      case 'amountDesc':
        return sorted.sort((a, b) => b.transferAmount - a.transferAmount);
      default:
        return sorted;
    }
  }

  getPaginatedTransactions(): Transaction[] {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredTransactions().slice(start, start + this.pageSize());
  }

  get totalPages(): number {
    return Math.ceil(this.filteredTransactions().length / this.pageSize());
  }

  getPages(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, this.currentPage() - Math.floor(maxVisible / 2));
    let end = Math.min(this.totalPages, start + maxVisible - 1);
    
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }

  onPageChange(page: number) {
    this.currentPage.set(page);
  }

  onPageSizeChange(size: number) {
    this.pageSize.set(size);
    this.currentPage.set(1);
  }

  getDateRange(): { fromDate: string; toDate: string } {
    const today = new Date();
    let fromDate = new Date();
    const toDate = today;

    switch (this.selectedRange()) {
      case 'last7days':
        fromDate.setDate(today.getDate() - 7);
        break;
      case 'last30days':
        fromDate.setDate(today.getDate() - 30);
        break;
      case 'last3months':
        fromDate.setMonth(today.getMonth() - 3);
        break;
      case 'last6months':
        fromDate.setMonth(today.getMonth() - 6);
        break;
      case 'lastyear':
        fromDate.setFullYear(today.getFullYear() - 1);
        break;
      case 'custom':
        fromDate = new Date(this.filterForm.get('fromDate')?.value || fromDate);
        break;
    }

    return {
      fromDate: this.formatDate(fromDate),
      toDate: this.formatDate(toDate)
    };
  }

  onDateRangeChange() {
    if (this.selectedRange() === 'custom') {
      this.showCustomDateRange.set(true);
    } else {
      this.showCustomDateRange.set(false);
      this.loadTransactions();
    }
  }

  applyCustomDateRange() {
    if (this.filterForm.get('fromDate')?.value && this.filterForm.get('toDate')?.value) {
      this.loadTransactions();
    } else {
      this.toastr.warning('Please select both from and to dates', 'Invalid Date Range');
    }
  }

  formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  resetFilters() {
    this.filterForm.reset({
      searchTerm: '',
      status: 'all',
      type: 'all',
      minAmount: '',
      maxAmount: '',
      fromDate: '',
      toDate: '',
      sortBy: 'dateDesc'
    });
    this.selectedRange.set('last30days');
    this.currentPage.set(1);
    this.loadTransactions();
  }

  updateChart() {
    const last30Days = this.getLast30Days();
    const currentUser = this.authService.currentUser();
    
    const sentAmounts = last30Days.map(day => {
      return this.transactions()
        .filter(t => {
          const tDate = new Date(t.dateCreated).toDateString();
          return tDate === day.toDateString() && t.fromAccountId === currentUser?.accountId;
        })
        .reduce((sum, t) => sum + t.transferAmount, 0);
    });
    
    const receivedAmounts = last30Days.map(day => {
      return this.transactions()
        .filter(t => {
          const tDate = new Date(t.dateCreated).toDateString();
          return tDate === day.toDateString() && t.toAccountId === currentUser?.accountId;
        })
        .reduce((sum, t) => sum + t.transferAmount, 0);
    });

    this.chartData.set({
      labels: last30Days.map(d => d.toLocaleDateString()),
      datasets: [
        { label: 'Amount Sent', data: sentAmounts, borderColor: '#dc3545', backgroundColor: 'rgba(220, 53, 69, 0.1)', fill: true, tension: 0.4 },
        { label: 'Amount Received', data: receivedAmounts, borderColor: '#28a745', backgroundColor: 'rgba(40, 167, 69, 0.1)', fill: true, tension: 0.4 }
      ]
    });
  }

  getLast30Days(): Date[] {
    const dates: Date[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      dates.push(date);
    }
    return dates;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      'COMPLETED': 'bg-success',
      'PENDING': 'bg-warning text-dark',
      'FAILED': 'bg-danger',
      'FLAGGED': 'bg-info',
      'BLOCKED': 'bg-dark'
    };
    return classes[status] || 'bg-secondary';
  }

  getTransactionType(transaction: Transaction): 'sent' | 'received' {
    const currentUser = this.authService.currentUser();
    return transaction.fromAccountId === currentUser?.accountId ? 'sent' : 'received';
  }

  exportToCSV() {
    const headers = ['ID', 'Date', 'Type', 'From Account', 'To Account', 'Amount', 'Description', 'Status'];
    const csvData = this.filteredTransactions().map(t => [
      t.transactionId,
      new Date(t.dateCreated).toLocaleString(),
      this.getTransactionType(t),
      t.fromAccountId,
      t.toAccountId,
      t.transferAmount,
      t.description || '',
      t.status
    ]);
    
    const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `transactions_${new Date().toISOString()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    this.toastr.success('Export completed', 'Success');
  }
}