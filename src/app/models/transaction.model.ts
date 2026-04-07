export interface Transaction {
  transactionId: number;
  fromAccountId: number;
  toAccountId: number;
  transferAmount: number;
  description: string;
  reference: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'FLAGGED' | 'BLOCKED';
  dateCreated: Date;
  lastUpdated: Date;
}

export interface TransferRequest {
  toAccountId: number;
  amount: number;
  reference?: string;
  description?: string;
  pin: string;
}

export interface TransactionHistoryParams {
  accountId: number;
  fromDate: string;
  toDate: string;
}