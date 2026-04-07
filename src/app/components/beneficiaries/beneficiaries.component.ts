import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { BeneficiaryService } from '../../core/services/beneficiary.service';
import { AuthService } from '../../core/services/auth.service';
import { Beneficiary } from '../../models/beneficiary.model';

@Component({
  selector: 'app-beneficiaries',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './beneficiaries.component.html',
  styleUrls: ['./beneficiaries.component.scss']
})
export class BeneficiariesComponent implements OnInit {
  private beneficiaryService = inject(BeneficiaryService);
  private authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private toastr = inject(ToastrService);
  
  beneficiaries = signal<Beneficiary[]>([]);
  loading = signal(false);
  showAddForm = signal(false);
  
  addForm: FormGroup;

  constructor() {
    this.addForm = this.fb.group({
      beneficiaryAccountId: ['', [Validators.required]],
      nickname: ['', [Validators.maxLength(50)]],
      isFavorite: [false]
    });
  }

  ngOnInit() {
    this.loadBeneficiaries();
  }

  loadBeneficiaries() {
    this.loading.set(true);
    this.beneficiaryService.getBeneficiaries().subscribe({
      next: (data) => {
        this.beneficiaries.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.toastr.error('Failed to load beneficiaries', 'Error');
        this.loading.set(false);
      }
    });
  }

  addBeneficiary() {
    if (this.addForm.invalid) {
      this.toastr.warning('Please enter beneficiary account ID', 'Missing Information');
      return;
    }

    this.loading.set(true);
    const currentUser = this.authService.currentUserValue;
    const newBeneficiary = {
      ...this.addForm.value,
      payerAccountId: currentUser?.accountId
    };

    this.beneficiaryService.addBeneficiary(newBeneficiary).subscribe({
      next: () => {
        this.toastr.success('Beneficiary added successfully', 'Success');
        this.loadBeneficiaries();
        this.showAddForm.set(false);
        this.addForm.reset();
        this.loading.set(false);
      },
      error: (error) => {
        this.toastr.error(error.error?.message || 'Failed to add beneficiary', 'Error');
        this.loading.set(false);
      }
    });
  }

  deleteBeneficiary(id: number) {
    if (confirm('Are you sure you want to delete this beneficiary?')) {
      this.beneficiaryService.deleteBeneficiary(id).subscribe({
        next: () => {
          this.toastr.success('Beneficiary deleted', 'Success');
          this.loadBeneficiaries();
        },
        error: () => this.toastr.error('Failed to delete beneficiary', 'Error')
      });
    }
  }

  toggleFavorite(beneficiary: Beneficiary) {
    // Implement favorite toggle logic
  }
}