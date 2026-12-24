// The same four tickets as Services/SeedData.cs in the Helpdesk API.
// Same ids, same wording. This service triages the tickets that API stores.

export interface Ticket {
  id: number;
  subject: string;
  body: string;
  urgency?: "low" | "medium" | "high";
  topic?: string;
  needsHuman?: boolean;
  triagedAt?: Date | null;
}

export const SAMPLE_TICKETS: Ticket[] = [
  {
    id: 1,
    subject: "Cannot log in",
    body: "Password reset email never arrives. This is the third time, and I have a demo in an hour.",
    triagedAt: null,
  },
  {
    id: 2,
    subject: "Invoice is wrong",
    body: "Charged twice for August. My card shows two charges of the same amount on the same day.",
    triagedAt: null,
  },
  {
    id: 3,
    subject: "Export is slow",
    body: "Exporting a month of tickets to CSV takes about four minutes. It used to be instant.",
    triagedAt: null,
  },
  {
    id: 4,
    subject: "Feature request",
    body: "Would be nice to have a dark theme.",
    triagedAt: null,
  },
];

/**
 * The workload for the cache task: 100 tickets, 60 with distinct text, then 40
 * exact repeats of the first 40. Every ticket has its own id, so a cache keyed
 * on id saves nothing and a cache keyed on text saves 40 calls in 100.
 */
export function buildCacheWorkload(): Ticket[] {
  const distinct: Ticket[] = [];
  for (let i = 0; i < 60; i++) {
    const base = SAMPLE_TICKETS[i % 4];
    distinct.push({
      ...base,
      id: 100 + i,
      body: base.body + " Order reference " + (1000 + i) + ".",
    });
  }
  const repeats = distinct.slice(0, 40).map((t, i) => ({ ...t, id: 200 + i }));
  return [...distinct, ...repeats];
}
