export interface Account {
  accountId: number;
  emailAddress: string;
  fullName: string;
  phoneNumber: string;
  balance: number;
  locked: boolean;
  active: boolean;
  dateCreated: Date;
  lastUpdated: Date;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  fullName: string;
  password: string;
  phoneNumber: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  account: Account;
}