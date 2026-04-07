export interface Beneficiary {
  id: number;
  payerAccountId: number;
  beneficiaryAccountId: number;
  nickname: string;
  isFavorite: boolean;
  dateCreated: Date;
  lastUpdated: Date;
}