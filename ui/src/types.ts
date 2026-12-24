// Lesson 3.3. Status is a union, not a plain string, so a typo like 'opne'
// is a compile error instead of a silent bug.
export type TicketStatus = 'open' | 'closed';

export interface Ticket {
  id: number;
  subject: string;
  status: TicketStatus;
  isUrgent: boolean;
  customerName?: string; // only on /api/tickets/list rows
  createdAt: string;
  closedAt?: string; // an open ticket has no closing time yet
}
