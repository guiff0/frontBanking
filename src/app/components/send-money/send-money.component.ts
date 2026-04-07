import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { TransactionService } from '../../core/services/transaction.service';
import { BeneficiaryService } from '../../core/services/beneficiary.service';
import { AuthService } from '../../core/services/auth.service';
import { Beneficiary } from '../../models/beneficiary.model';

@Component({
  selector: 'app-send-money',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './send-money.component.html',
  styleUrls: ['./send-money.component.scss']
})
export class SendMoneyComponent implements OnInit {
  private fb = inject(FormBuilder);
  private transactionService = inject(TransactionService);
  private beneficiaryService = inject(BeneficiaryService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastr = inject(ToastrService);
  
  transferForm: FormGroup;
  beneficiaries = signal<Beneficiary[]>([]);
  loading = signal(false);
  currentStep = signal(1);
  totalSteps = 3;
  showPin = signal(false);

  constructor() {
    this.transferForm = this.fb.group({
      toAccountId: ['', Validators.required],
      amount: ['', [Validators.required, Validators.min(1)]],
      reference: ['', Validators.maxLength(50)],
      description: ['', Validators.maxLength(200)],
      pin: ['', [Validators.required, Validators.pattern('^[0-9]{4,6}$')]]
    });
  }

  ngOnInit() {
    this.loadBeneficiaries();
  }

  loadBeneficiaries() {
    this.beneficiaryService.getBeneficiaries().subscribe({
      next: (data) => this.beneficiaries.set(data),
      error: () => this.toastr.error('Failed to load beneficiaries', 'Error')
    });
  }

  nextStep() {
    if (this.currentStep() === 1 && !this.transferForm.get('toAccountId')?.value) {
      this.toastr.warning('Please select a beneficiary', 'Missing Information');
      return;
    }
    if (this.currentStep() === 2 && (!this.transferForm.get('amount')?.value || this.transferForm.get('amount')?.value <= 0)) {
      this.toastr.warning('Please enter a valid amount', 'Missing Information');
      return;
    }
    if (this.currentStep() < this.totalSteps) {
      this.currentStep.update(s => s + 1);
    }
  }

  previousStep() {
    if (this.currentStep() > 1) this.currentStep.update(s => s - 1);
  }

  onSubmit() {
    if (this.transferForm.invalid) {
      this.toastr.error('Please fill all required fields', 'Invalid Form');
      return;
    }

    this.loading.set(true);
    const currentUser = this.authService.currentUserValue;
    const transferData = { ...this.transferForm.value, fromAccountId: currentUser?.accountId };

    this.transactionService.sendMoney(transferData).subscribe({
      next: () => {
        this.toastr.success('Money transferred successfully!', 'Success');
        this.router.navigate(['/transactions']);
        this.loading.set(false);
      },
      error: (error) => {
        this.toastr.error(error.error?.message || 'Transfer failed', 'Error');
        this.loading.set(false);
      }
    });
  }

  getSelectedBeneficiary(): Beneficiary | undefined {
    const accountId = this.transferForm.get('toAccountId')?.value;
    return this.beneficiaries().find(b => b.beneficiaryAccountId === accountId);
  }
}