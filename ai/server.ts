import express, { Request, Response } from "express";
import { FakeLlmClient } from "./llmClient";
import { triageTicket } from "./triage";
import { Ticket } from "./tickets";

const app = express();
app.use(express.json());

// Create the fake AI client. // The fake client stands in for the real SDK, exactly as it did in weeks 4 to 6.
// Swapping in a real client is a one-line change here and nowhere else.
const client = new FakeLlmClient();

//// 1. POST /triage
//    Body: { subject: string, body: string }
//    400 when either field is missing.
//    Otherwise build a Ticket ({ id: 0, subject, body, triagedAt: null }), pass it
//    to triageTicket with the client, and return { urgency, topic, needsHuman }
//    as JSON. When the ticket comes back unclassified, return 502 so the API
//    takes its fallback path.

app.post("/triage", async (req: Request, res: Response) => {
  const { subject, body } = req.body ?? {};

  // Check that both fields are provided.
  if (
    typeof subject !== "string" || subject.trim().length === 0 ||
    typeof body !== "string" || body.trim().length === 0
  ) {
    return res.status(400).json({
      error: "subject and body are required"
    });
  }

  // Build a ticket.
  const ticket: Ticket = {
    id: 0,
    subject,
    body,
    triagedAt: null,
  };

  try {
    // Pass the ticket to the existing triage function.
    const result = await triageTicket(ticket, client);

    // Check whether classification succeeded.
    if (
      !result.triagedAt ||
      result.urgency === undefined ||
      result.topic === undefined ||
      result.needsHuman === undefined
    ) {
      return res.status(502).json({
        error: "ticket could not be classified"
      });
    }

    // Return the classification as JSON.
    return res.json({
      urgency: result.urgency,
      topic: result.topic,
      needsHuman: result.needsHuman,
    });
  } catch (error) {
    console.error("triage endpoint failed", error);
    return res.status(502).json({
      error: "ticket could not be classified"
    });
  }
});

// Render supplies PORT; locally the service keeps its usual port.
const port = Number(process.env.PORT ?? 5179);
app.listen(port, "0.0.0.0", () => console.log(`ai service on ${port}`));

