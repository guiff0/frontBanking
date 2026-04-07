import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastr = inject(ToastrService);
  
  registerForm: FormGroup;
  loading = signal(false);
  currentStep = signal(1);
  showPassword = signal(false);
  showConfirmPassword = signal(false);
  
  passwordStrength = { hasUpperCase: false, hasLowerCase: false, hasNumber: false, hasSpecialChar: false, minLength: false };

  constructor() {
    this.registerForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phoneNumber: ['', [Validators.required, Validators.pattern('^[+0-9]{10,15}$')]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      acceptTerms: [false, Validators.requiredTrue],
      acceptPrivacyPolicy: [false, Validators.requiredTrue]
    }, { validator: this.passwordMatchValidator });
    
    this.registerForm.get('password')?.valueChanges.subscribe((p: string) => this.checkPasswordStrength(p));
  }

  passwordMatchValidator(g: AbstractControl): ValidationErrors | null {
    return g.get('password')?.value === g.get('confirmPassword')?.value ? null : { mismatch: true };
  }

  checkPasswordStrength(p: string) {
    this.passwordStrength = {
      hasUpperCase: /[A-Z]/.test(p), hasLowerCase: /[a-z]/.test(p), hasNumber: /[0-9]/.test(p),
      hasSpecialChar: /[!@#$%^&*]/.test(p), minLength: p.length >= 8
    };
  }

  getStrengthPercent(): number { return Object.values(this.passwordStrength).filter(v => v).length * 20; }
  getStrengthText(): string { const p = this.getStrengthPercent(); return p === 100 ? 'Strong' : p >= 60 ? 'Good' : p >= 40 ? 'Fair' : 'Weak'; }
  getStrengthColor(): string { const p = this.getStrengthPercent(); return p === 100 ? 'success' : p >= 60 ? 'info' : p >= 40 ? 'warning' : 'danger'; }

  nextStep() { if (this.currentStep() < 3) this.currentStep.update(s => s + 1); }
  previousStep() { if (this.currentStep() > 1) this.currentStep.update(s => s - 1); }

  onSubmit() {
    if (this.registerForm.invalid) { this.toastr.error('Please fill all required fields', 'Error'); return; }
    this.loading.set(true);
    this.authService.register(this.registerForm.value).subscribe({
      next: () => { this.toastr.success('Registration successful! Please login.', 'Success'); this.router.navigate(['/login']); this.loading.set(false); },
      error: (e) => { this.toastr.error(e.error?.message || 'Registration failed', 'Error'); this.loading.set(false); }
    });
  }
}