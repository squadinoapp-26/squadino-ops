"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ApprovalActions({ id, type }: { id: string; type?: string }) {
  // New-signup requests are always decided with a written reason; for "reject this signup" approving makes the rejection
  // final and turning it down puts the signup back in the queue, for a pre-approval approving creates the club, and for a
  // correction approving changes the signup's details and declining leaves them as they were.
  const signupReject = type === "SIGNUP_REJECT";
  const preapprove = type === "SIGNUP_PREAPPROVE";
  const signupEdit = type === "SIGNUP_EDIT";
  const freeDays = type === "FREE_DAYS";
  const noteRequired = signupReject || preapprove || signupEdit || freeDays;
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState("");

  async function decide(decision: "approve" | "reject") {
    setBusy(decision);
    setError("");
    const res = await fetch(`/api/change-requests/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, note }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "That didn't work.");
      router.refresh();
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-4 space-y-3">
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
        placeholder={noteRequired ? "Your reason (required, recorded with your name)" : "Note (optional, shown to the team)"}
        className="w-full bg-slate-700 border border-slate-600 text-white rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      <div className="flex gap-3">
        <button type="button" onClick={() => decide("approve")} disabled={busy !== null || (noteRequired && !note.trim())}
          className="bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-xl transition-colors">
          {busy === "approve" ? "Approving…" : signupReject ? "Approve rejection" : preapprove ? "Approve & create club" : signupEdit ? "Approve correction" : freeDays ? "Approve and give the free days" : "Approve and apply"}
        </button>
        <button type="button" onClick={() => decide("reject")} disabled={busy !== null || (noteRequired && !note.trim())}
          className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-sm font-semibold px-5 py-2 rounded-xl transition-colors">
          {busy === "reject" ? (signupReject ? "Re-instating…" : preapprove ? "Sending back…" : signupEdit ? "Declining…" : "Rejecting…") : signupReject ? "Re-instate signup" : preapprove ? "Send back for review" : signupEdit ? "Decline correction" : "Reject"}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
