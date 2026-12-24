// A stand-in for a real LLM client. No network needed.
//
// The SHAPE is the real thing. Both Anthropic and OpenAI take a model, a list of
// messages with roles, and a token ceiling, and both return the text alongside a
// usage count. Learn this shape here and the real SDK is a rename, not a
// surprise on your first day.
//
// The behaviour is deliberately realistic too: slow, occasionally failing, and
// capable of returning the malformed responses real models actually produce.
//
// Like a real model, it answers what you ask. It reads your messages and picks
// one of three kinds of answer:
//
//   1. You gave it reference material with a section name such as
//      "Refunds > Eligibility": a short reply that quotes the first section it
//      was given and cites that section in square brackets.
//   2. You asked for a classification (the messages mention urgency or
//      needsHuman, or say triage or classify without asking for a summary):
//      the triage JSON in TRIAGE_ANSWER.
//   3. Anything else: a one-line summary of the ticket.
//
// Material with no section names gets a reply saying it cannot cite a source,
// because there is nothing to cite.
//
// It is deterministic: the same messages always get the same answer. Canned
// responses and forced failures (see FakeClientOptions) come first, so a test
// can still script exactly what happens.

export type FailureKind = "rate_limit" | "timeout" | "bad_request" | null;

export class LlmError extends Error {
  constructor(public kind: FailureKind, message: string) {
    super(message);
  }
}

/**
 * A message in the conversation.
 *
 * "system" sets the rules and is not part of the dialogue.
 * "user" is what you send. "assistant" is what the model said, and you include
 * previous assistant turns when you want it to remember them. The model has no
 * memory of its own: every call carries the whole conversation.
 */
export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface CreateRequest {
  /** Pin the version. A silent upgrade moves every score you have recorded. */
  model: string;
  messages: Message[];
  /** A ceiling, not a target. Protects you from a runaway reply. */
  maxTokens?: number;
  /** 0 for classification. Anything above it is asking for variety you do not want. */
  temperature?: number;
}

export interface CreateResponse {
  content: string;
  model: string;
  /** What you are billed on. Multiply by the rate to get the bill. */
  usage: { inputTokens: number; outputTokens: number };
  /** "max_tokens" means it was cut off mid-sentence. Check it. */
  stopReason: "end_turn" | "max_tokens";
}

export interface FakeClientOptions {
  /** Force every call to fail this way. */
  alwaysFail?: FailureKind;
  /** Canned responses, returned in order then repeated. Used instead of reading the request. */
  responses?: string[];
  /** Simulated latency in ms. Real calls take seconds. */
  latencyMs?: number;
}

/** What the fake model answers when it is asked to classify a ticket. */
export const TRIAGE_ANSWER =
  '{"urgency": "high", "topic": "account_access", "needsHuman": true}';

// A section name in the material, such as "Refunds > Eligibility" or
// "Data > CSV export": one capitalised word, " > ", then one to three words.
const SECTION = /\b([A-Z][A-Za-z]+) > ([A-Z][A-Za-z]*(?: [a-z]+){0,2})/;

/** Picks the kind of answer a real model would give to these messages. */
function answerFor(messages: Message[]): string {
  const all = messages.map((m) => m.content).join("\n");
  const userTurns = messages.filter((m) => m.role === "user");
  const lastUser = userTurns.length ? userTurns[userTurns.length - 1].content : all;

  // 1. Reference material with a section name: answer from it and cite it.
  const section = SECTION.exec(all);
  if (section) {
    const source = `${section[1]} > ${section[2]}`.replace(/ (text|content|body)$/, "");
    const quote = all
      .slice(section.index + section[0].length)
      .replace(/^\s*\([^)]*\)/, "")
      .replace(/^[\s\]\)\}"'`:,=-]*/, "")
      .replace(/^(text|content|body)["']?\s*[:=]\s*["']?/i, "")
      .split(/\n|",|"\}/)[0]
      .trim()
      .slice(0, 200);
    if (quote) return `From our handbook: "${quote}" [${source}]`;
    return `The handbook covers this under ${source}. [${source}]`;
  }

  // 2. A request to classify: the triage JSON. Naming the fields is the
  //    strongest sign; "triage" or "classify" count unless it asked for a summary.
  const asksForSummary = /summar/i.test(all);
  if (/urgency|needshuman/i.test(all)) return TRIAGE_ANSWER;
  if (!asksForSummary && /triage|classif/i.test(all)) return TRIAGE_ANSWER;

  // 3. Reference material without any section name: it cannot cite anything.
  if (!asksForSummary && /reference material|knowledge base|handbook|documentation/i.test(all)) {
    return "I found some material, but none of it said which section it came from, so I cannot cite a source.";
  }

  // 4. Anything else: summarise the ticket in one line.
  const body = /body:\s*([\s\S]*)/i.exec(lastUser)?.[1] ?? lastUser;
  const text = body.replace(/^\s*summari[sz]e[^:\n]*:\s*/i, "").replace(/\s+/g, " ").trim();
  const firstSentence = /^.*?[.!?](?= |$)/.exec(text)?.[0] ?? text;
  return firstSentence ? `Summary: ${firstSentence.slice(0, 120)}` : "Summary: the ticket is empty.";
}

export class FakeLlmClient {
  public callCount = 0;
  private index = 0;

  constructor(private opts: FakeClientOptions = {}) {}

  async create(request: CreateRequest): Promise<CreateResponse> {
    this.callCount++;
    await new Promise((r) => setTimeout(r, this.opts.latencyMs ?? 5));

    if (this.opts.alwaysFail) {
      throw new LlmError(this.opts.alwaysFail, "simulated " + this.opts.alwaysFail);
    }

    let content: string;
    if (this.opts.responses && this.opts.responses.length) {
      content = this.opts.responses[this.index % this.opts.responses.length];
      this.index++;
    } else {
      content = answerFor(request.messages);
    }

    // Roughly four characters per token. Real tokenisers differ, the arithmetic
    // does not.
    const inputChars = request.messages.reduce((n, m) => n + m.content.length, 0);

    return {
      content,
      model: request.model,
      usage: {
        inputTokens: Math.ceil(inputChars / 4),
        outputTokens: Math.ceil(content.length / 4),
      },
      stopReason: "end_turn",
    };
  }
}

/** The model this service is pinned to. Change it deliberately, never silently. */
export const MODEL = "claude-sonnet-4-5";

/** The six responses lesson 4.2 asks you to handle. */
export const SAMPLE_RESPONSES = [
  // 1. clean and valid
  '{"urgency": "high", "topic": "account_access", "needsHuman": true}',

  // 2. wrapped in a markdown code fence. Extremely common.
  '\u0060\u0060\u0060json\n{"urgency": "low", "topic": "feature_request", "needsHuman": false}\n\u0060\u0060\u0060',

  // 3. prose before the JSON
  'Here is the classification:\n{"urgency": "medium", "topic": "bug", "needsHuman": false}',

  // 4. an urgency you never allowed
  '{"urgency": "extremely high", "topic": "billing", "needsHuman": true}',

  // 5. needsHuman arrived as a string
  '{"urgency": "low", "topic": "other", "needsHuman": "yes"}',

  // 6. not JSON at all
  'This ticket seems fairly urgent to me.',
];
