import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { Transaction, TransferRequest, TransactionHistoryParams } from '../../models/transaction.model';

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  private apiService = inject(ApiService);
  private transactionEndpoint = '/core-banking/transaction';

  sendMoney(transaction: TransferRequest): Observable<Transaction> {
    return this.apiService.post<Transaction>(this.transactionEndpoint, transaction);
  }

  getTransactionHistory(params: TransactionHistoryParams): Observable<Transaction[]> {
    return this.apiService.get<Transaction[]>(`${this.transactionEndpoint}/transactionHistory`, params);
  }

  getAllTransactions(accountId: number): Observable<Transaction[]> {
    return this.apiService.get<Transaction[]>(`${this.transactionEndpoint}/transactionHistory`, { accountId });
  }

  getTransactionById(transactionId: number): Observable<Transaction> {
    return this.apiService.get<Transaction>(`${this.transactionEndpoint}/${transactionId}`);
  }
}