"use client";
import { useState } from "react";
import { NOTES_MAX, type FreeDaysDraft } from "@/lib/freeDaysDraft";

const field = "w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
const label = "block text-sm font-medium text-slate-200 mb-1";

// "Write it for me": a few key words in, a draft of the title and the two boxes out. It only fills the boxes; staff read and edit them,
// the live preview shows the real email, and nothing is sent until the normal reason / confirm / approval steps.
export default function DraftHelper({ hasText, onDraft }: { hasText: boolean; onDraft: (d: FreeDaysDraft) => void }) {
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  async function write() {
    if (busy) return;
    if (hasText && !window.confirm("This replaces the title and the two boxes below. Continue?")) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/free-days/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ notes }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.draft) {
        setMsg({ kind: "error", text: typeof data.error === "string" ? data.error : "That didn't work. Try again, or type the boxes yourself." });
      } else {
        onDraft(data.draft as FreeDaysDraft);
        setMsg({ kind: "ok", text: "Drafted. Read it, change anything that isn't right, and check the preview." });
      }
    } catch {
      setMsg({ kind: "error", text: "That didn't work. Check your connection and try again." });
    }
    setBusy(false);
  }

  return (
    <div className="rounded-xl border border-slate-600 p-3 space-y-2" role="group" aria-labelledby="fd-draft-h">
      <h3 id="fd-draft-h" className="font-medium text-sm text-slate-200">Not sure what to write?</h3>
      <label htmlFor="fd-draft-notes" className={label}>Type a few key words about what went wrong, for example &quot;app down Tuesday morning, hosting fault&quot;</label>
      <textarea id="fd-draft-notes" className={field} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={NOTES_MAX} />
      <button type="button" onClick={write} disabled={busy || notes.trim().length < 3}
        className="rounded-xl bg-slate-600 hover:bg-slate-500 text-white text-sm font-medium px-4 py-2 disabled:opacity-60 disabled:cursor-not-allowed">
        {busy ? "Writing…" : "Write it for me"}
      </button>
      {msg && <p role={msg.kind === "error" ? "alert" : "status"} className={`text-sm ${msg.kind === "error" ? "text-red-300" : "text-green-300"}`}>{msg.text}</p>}
      <p className="text-xs text-slate-400">Only your key words are sent to the writing helper (no club or customer details). You always read and edit the result before anything is sent.</p>
    </div>
  );
}
