import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Beneficiary } from '../../models/beneficiary.model';

@Injectable({
  providedIn: 'root'
})
export class BeneficiaryService {
  private apiService = inject(ApiService);
  private beneficiaryEndpoint = '/core-banking/beneficiary';

  getBeneficiaries(): Observable<Beneficiary[]> {
    return this.apiService.get<Beneficiary[]>(this.beneficiaryEndpoint);
  }

  getBeneficiariesByPayerAccount(payerAccountId: number): Observable<Beneficiary[]> {
    return this.apiService.get<Beneficiary[]>(this.beneficiaryEndpoint, { payerAccountId });
  }

  addBeneficiary(beneficiary: Partial<Beneficiary>): Observable<Beneficiary> {
    return this.apiService.post<Beneficiary>(this.beneficiaryEndpoint, beneficiary);
  }

  deleteBeneficiary(beneficiaryId: number): Observable<void> {
    return this.apiService.delete<void>(`${this.beneficiaryEndpoint}/${beneficiaryId}`);
  }

  getBeneficiaryIds(): Observable<{ beneficiary: string; status: string }[]> {
    return this.apiService.get<{ beneficiary: string; status: string }[]>(`${this.beneficiaryEndpoint}/beneficiary-ids`);
  }
}