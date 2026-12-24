"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Found { id: string; name: string; code: string; slug: string; active: boolean }

// "Are you a returning club?": shows what the customer typed and lets staff link this signup to the OLD club it replaces. Only a
// record is made; nothing is copied. A written reason is required because a typed name is not proof of who someone is.
export default function ReturningClubBox({ signupId, answer }: { signupId: string; answer: string | null }) {
  const router = useRouter();
  const [q, setQ] = useState(answer ?? "");
  const [found, setFound] = useState<Found[] | null>(null);
  const [picked, setPicked] = useState<Found | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function search() {
    setError("");
    setPicked(null);
    const res = await fetch(`/api/clubs/search?q=${encodeURIComponent(q)}`);
    const data = await res.json().catch(() => ({}));
    setFound(res.ok ? data.clubs ?? [] : []);
    if (!res.ok) setError(data.error ?? "Search failed");
  }

  async function link() {
    if (!picked) return;
    setBusy(true);
    setError("");
    const res = await fetch(`/api/signups/${signupId}/link`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oldClubId: picked.id, note }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "That didn't work.");
    setPicked(null);
    setFound(null);
    setNote("");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search for the old club by name, code or web address" maxLength={80}
          placeholder="Old club's name, code or web address"
          className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
        <button type="button" onClick={search} className="bg-slate-700 hover:bg-slate-600 text-sm font-semibold px-4 py-2 rounded-xl">Search</button>
      </div>
      {found && found.length === 0 && <p className="text-sm text-slate-400">No club matched. Try a shorter name.</p>}
      {found && found.length > 0 && (
        <ul className="space-y-1.5">
          {found.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setPicked(c)}
                className={`w-full text-left rounded-xl border px-3 py-2 text-sm ${picked?.id === c.id ? "border-green-600 bg-green-900/30" : "border-slate-700 hover:bg-slate-700/40"}`}>
                <span className="font-medium">{c.name}</span>{" "}
                <span className="text-slate-400 font-mono text-xs">{c.code} · {c.slug}</span>
                {!c.active && <span className="ml-2 text-xs text-amber-300">switched off</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {picked && (
        <div className="space-y-2">
          <label htmlFor="link-note" className="block text-xs uppercase tracking-wide text-slate-500">How do you know it&apos;s the same customer? (required)</label>
          <textarea id="link-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2}
            placeholder="For example: same owner email as the old club's admin. Recorded with your name."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
          <button type="button" onClick={link} disabled={busy || !note.trim()}
            className="bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-xl">
            {busy ? "Linking…" : `Link to ${picked.name}`}
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
