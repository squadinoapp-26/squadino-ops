// The call to Claude for the Free days "Write it for me" button (plain fetch, no SDK, like every other outside service here).
// Needs ANTHROPIC_API_KEY on this project; without it the button says it isn't set up and the boxes can still be typed by hand.
// Only the staff member's key words go out: no account, owner or customer data is ever sent. Identical copy in squadino-progress-ops (this one is the club console).
import { draftSystemPrompt, parseDraftReply, type DraftProduct, type FreeDaysDraft } from "./freeDaysDraft";

const MODEL = "claude-sonnet-5-5";
const TIMEOUT_MS = 25_000;

/** A draft for the three boxes, or a sentence for the person saying why there isn't one. Never throws. */
export async function draftFreeDaysText(notes: string, product: DraftProduct): Promise<FreeDaysDraft | string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return "Drafting isn't set up yet (the ANTHROPIC_API_KEY setting is missing). You can type the boxes yourself.";
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 800,
        system: draftSystemPrompt(product),
        messages: [{ role: "user", content: `Key words from the support team:\n"""\n${notes}\n"""` }],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error(`Free days draft: Claude answered ${res.status}`);
      return "The writing helper couldn't be reached just now. Try again in a minute, or type the boxes yourself.";
    }
    const data: unknown = await res.json();
    const blocks = (data as { content?: unknown })?.content;
    const text = Array.isArray(blocks)
      ? blocks.map((b) => (b && typeof b === "object" && (b as { type?: unknown }).type === "text" && typeof (b as { text?: unknown }).text === "string" ? (b as { text: string }).text : "")).join("")
      : "";
    return parseDraftReply(text);
  } catch (e) {
    console.error("Free days draft failed:", e instanceof Error ? e.name : e);
    return "The writing helper couldn't be reached just now. Try again in a minute, or type the boxes yourself.";
  }
}
