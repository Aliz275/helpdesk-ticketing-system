import { FakeLlmClient, LlmError, MODEL, SAMPLE_RESPONSES } from "./llmClient";
import { Ticket, SAMPLE_TICKETS } from "./tickets";
import { TRIAGE_PROMPT, TRIAGE_PROMPT_VERSION } from "./triage.v1";

export interface TriageResult {
  urgency: "low" | "medium" | "high";
  topic: string;
  needsHuman: boolean;
}

// ── Lesson 4.1, done ──────────────────────────────────────────────────────────
// 1,000 tickets a day at 500 tokens each is 15 million tokens a month. At a
// pound per million that is about fifteen pounds. At ten pounds per million it
// is a hundred and fifty. The model you pick is a pricing decision.

const RETRYABLE = ["rate_limit", "timeout"];

export async function summariseTicket(
  ticket: Ticket,
  client: FakeLlmClient,
): Promise<string> {
  let gap = 200;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await client.create({
        model: MODEL,
        maxTokens: 100,
        messages: [
          { role: "system", content: "You summarise support tickets in one sentence." },
          { role: "user", content: ticket.body },
        ],
      });
      return res.content;
    } catch (err) {
      const kind = err instanceof LlmError ? err.kind : null;

      if (!kind || !RETRYABLE.includes(kind) || attempt === 3) {
        // Never an empty catch. The ticket id is what makes this searchable.
        console.error(`triage: summarise failed for ticket ${ticket.id}`, { kind, attempt });
        return ticket.body.slice(0, 100) + "...";
      }

      await new Promise((r) => setTimeout(r, gap));
      gap *= 2;
    }
  }

  return ticket.body.slice(0, 100) + "...";
}

// ── Lesson 4.2, done ──────────────────────────────────────────────────────────
// When this returns null the product shows the ticket as untriaged and routes it
// to a human. It does NOT fall back to "low". An unclassified urgent ticket that
// looks low is how somebody's angry customer waits three days.

const URGENCIES = ["low", "medium", "high"];

export function parseTriage(raw: string): TriageResult | null {
  // Models wrap JSON in fences and prefaces. Take the first {...} block.
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) {
    console.error("triage: no JSON found in response", { raw: raw.slice(0, 120) });
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    console.error("triage: JSON did not parse", { raw: match[0].slice(0, 120) });
    return null;
  }

  const p = parsed as Record<string, unknown>;

  // Validate the VALUES, not just the types. "urgent" is a string and still wrong.
  if (typeof p.urgency !== "string" || !URGENCIES.includes(p.urgency)) {
    console.error("triage: urgency not in the allowed set", { got: p.urgency });
    return null;
  }
  if (typeof p.topic !== "string" || p.topic.length === 0) {
    console.error("triage: topic missing");
    return null;
  }
  if (typeof p.needsHuman !== "boolean") {
    console.error("triage: needsHuman was not a boolean", { got: p.needsHuman });
    return null;
  }

  return {
    urgency: p.urgency as TriageResult["urgency"],
    topic: p.topic,
    needsHuman: p.needsHuman,
  };
}

// ── Lesson 4.3, done ──────────────────────────────────────────────────────────
// The prompt lives in triage.v1.ts and is versioned. When you change it, bump
// the version and run the eval set, or you will not know what the change did.
// See lesson 6.3.

export async function triageTicket(
  ticket: Ticket,
  client: FakeLlmClient,
): Promise<Ticket> {
  if (ticket.triagedAt) return ticket;   // idempotent: safe to run twice

  let raw: string;
  try {
    const res = await client.create({
      model: MODEL,
      // 0 for classification. Anything higher is asking for variety in a job
      // where you want the same answer every time.
      temperature: 0,
      maxTokens: 200,
      messages: [
        { role: "system", content: TRIAGE_PROMPT },
        { role: "user", content: `Subject: ${ticket.subject}\nBody: ${ticket.body}` },
      ],
    });
    raw = res.content;
  } catch (err) {
    console.error(`triage: call failed for ticket ${ticket.id}`, err);
    return ticket;                        // stays unclassified, on purpose
  }

  const result = parseTriage(raw);
  if (!result) return ticket;

  return { ...ticket, ...result, triagedAt: new Date() };
}

// ── Lesson 4.4, done ──────────────────────────────────────────────────────────
// Keyed on the text, not the id. The workload has 60 distinct tickets and 40
// exact repeats under new ids: keyed on id that is 100 calls, keyed on text 60.

const cache = new Map<string, TriageResult>();

const cacheKey = (t: Ticket) => `${TRIAGE_PROMPT_VERSION}:${t.subject}\n${t.body}`;

export async function triageWithCache(
  ticket: Ticket,
  client: FakeLlmClient,
): Promise<TriageResult | null> {
  const key = cacheKey(ticket);

  const hit = cache.get(key);
  if (hit) return hit;

  const triaged = await triageTicket(ticket, client);
  if (!triaged.triagedAt) return null;    // never cache a failure

  const result: TriageResult = {
    urgency: triaged.urgency!,
    topic: triaged.topic!,
    needsHuman: triaged.needsHuman!,
  };

  cache.set(key, result);
  return result;
}
