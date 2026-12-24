// The triage prompt lives here, not inside triage.ts.

export const TRIAGE_PROMPT_VERSION = "triage.v1";

export const TRIAGE_PROMPT = [
  "You classify support tickets for a software company.",
  "",
  "Reply with JSON only, in exactly this shape:",
  '{ "urgency": "low" | "medium" | "high", "topic": string, "needsHuman": boolean }',
  "",
  "urgency low: a question or a nice-to-have, nobody is blocked.",
  "urgency medium: something is degraded but the customer can still work.",
  "urgency high: the customer is blocked, or money is involved.",
  "",
  "needsHuman is true when the customer sounds angry, or money is involved, or",
  "you are unsure. When you cannot tell, prefer true. A human reading one extra",
  "ticket is cheap. An angry customer waiting three days is not.",
  "",
  "Example:",
  "Subject: Card declined at checkout",
  "Body: I have tried three times and cannot pay.",
  '{ "urgency": "high", "topic": "billing", "needsHuman": true }',
].join("\n");

export function buildTriagePrompt(subject: string, body: string): string {
  return TRIAGE_PROMPT + "\n\nSubject: " + subject + "\nBody: " + body;
}
