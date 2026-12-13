export type CreditStatus = 'PENDING' | 'ACCEPTED' | 'REFUSED';
export type CreditSource = 'ANGULAR' | 'TELEGRAM';

export interface CustomerInfo {
  name: string;
  email: string;
}

export interface CreditRequest {
  id: string;
  reference: string;
  ownerSub: string;
  customerId?: number;
  customer?: CustomerInfo | null;
  amount: number;
  durationMonths: number;
  status: CreditStatus;
  decisionReason?: string | null;
  decidedBy?: string | null;
  submittedAt: string;
  decidedAt?: string | null;
  source: CreditSource;
}

export interface CreditDashboard {
  pending: number;
  accepted: number;
  refused: number;
  avgDecisionHours: number;
}

export interface AppNotification {
  id: number;
  reference: string;
  message: string;
  read: boolean;
  createdAt: string;
}
