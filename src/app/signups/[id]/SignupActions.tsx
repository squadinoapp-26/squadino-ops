"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { normaliseSubdomain, subdomainProblem, type SubdomainSuggestion } from "@/lib/subdomain";
import WebAddressSuggestions from "@/components/WebAddressSuggestions";
import { CUSTOMER_MESSAGE_MAX } from "@/lib/signupRejectedEmail";

// Super admins and admins approve or reject here and now, and always say why. Everyone else (moderators, customer
// care) can only PRE-APPROVE (optional notes) or ask for a rejection (a reason is required): both go to an admin.
export default function SignupActions({
  id,
  needsPaymentCheck,
  canReview,
  isAdmin,
  suggestedSubdomain,
  suggestions,
  takenSlugs,
  rootDomain,
}: {
  id: string;
  // Paid plans: the reviewer confirms they've checked the payment before approving.
  needsPaymentCheck: boolean;
  canReview: boolean;
  isAdmin: boolean;
  // The short address filled in to start with (the first free choice from the club name); the reviewer can change it.
  suggestedSubdomain: string;
  // All the short choices shown under the box, and the ones another club already uses.
  suggestions: SubdomainSuggestion[];
  takenSlugs: string[];
  rootDomain: string;
}) {
  const router = useRouter();
  const [subdomain, setSubdomain] = useState(suggestedSubdomain);
  const [paymentChecked, setPaymentChecked] = useState(false);
  // How the payment was checked: required once the box is ticked, and recorded with the ticker's name.
  const [paymentNote, setPaymentNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  // Rejecting emails the customer unless this is switched off; the message is optional and is the only part of the reason they see.
  const [emailCustomer, setEmailCustomer] = useState(true);
  const [customerMessage, setCustomerMessage] = useState("");
  // An admin's reason for approving (required) or a pre-approver's notes for the admin (optional).
  const [approveText, setApproveText] = useState("");

  const slug = normaliseSubdomain(subdomain);
  const slugProblem = subdomainProblem(slug)
    ?? (takenSlugs.includes(slug) ? `${slug}.${rootDomain} is already taken — pick another web address.` : null);

  async function approve() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/signups/${id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentChecked, paymentNote, slug, ...(isAdmin ? { reason: approveText } : { notes: approveText }) }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      // An admin goes straight on to the club, where the subdomain and setup email are done; a pre-approval goes to the admins.
      router.push(isAdmin && data.clubId ? `/clubs/${data.clubId}` : "/signups");
      router.refresh();
    } else {
      setError(data.error ?? "Failed to approve");
      setBusy(false);
    }
  }

  async function reject() {
    if (!reason.trim()) {
      setError("Give a reason for rejecting this signup.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch(`/api/signups/${id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, emailCustomer, customerMessage }),
    });
    if (res.ok) {
      router.push("/signups");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to reject");
      setBusy(false);
    }
  }

  if (!canReview) {
    return <p className="text-sm text-slate-400">Only platform staff can approve or reject signups.</p>;
  }

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-lg bg-red-950 text-red-300 px-3 py-2 text-sm">{error}</p>}
      {!rejecting ? (
        <div className="space-y-4">
        <div>
          <label htmlFor="approve-subdomain" className="block text-xs uppercase tracking-wide text-slate-500 mb-1.5">Web address</label>
          <div className="flex items-center rounded-xl bg-slate-900 border border-slate-700 focus-within:border-slate-500">
            <input id="approve-subdomain" value={subdomain} onChange={(e) => { setSubdomain(e.target.value); setError(""); }}
              onBlur={() => setSubdomain(slug)} spellCheck={false} autoCapitalize="none"
              className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <span className="pr-3 text-sm font-mono text-slate-500">.{rootDomain}</span>
          </div>
          <p className={`text-xs mt-1.5 ${slugProblem ? "text-red-400" : "text-slate-500"}`}>
            {slugProblem ?? `Keep it short and easy to type. The club will use ${slug}.${rootDomain}.`}
          </p>
          <WebAddressSuggestions suggestions={suggestions} taken={takenSlugs} current={slug} rootDomain={rootDomain}
            onPick={(picked) => { setSubdomain(picked); setError(""); }} />
        </div>
        {needsPaymentCheck && (
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={paymentChecked} onChange={(e) => setPaymentChecked(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded" />
            <span className="text-sm text-slate-300">I&apos;ve checked this signup&apos;s payment</span>
          </label>
        )}
        {needsPaymentCheck && paymentChecked && (
          <div>
            <label htmlFor="payment-note" className="block text-xs uppercase tracking-wide text-slate-500 mb-1.5">How did you check the payment? (required)</label>
            <textarea id="payment-note" value={paymentNote} onChange={(e) => { setPaymentNote(e.target.value); setError(""); }} maxLength={500} rows={2}
              placeholder="For example: paid $49 in Stripe, subscription shows Trialing. Recorded with your name."
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
          </div>
        )}
        <div>
          <label htmlFor="approve-text" className="block text-xs uppercase tracking-wide text-slate-500 mb-1.5">
            {isAdmin ? "Reason for approving (required)" : "Notes for the admin (optional)"}
          </label>
          <textarea id="approve-text" value={approveText} onChange={(e) => { setApproveText(e.target.value); setError(""); }} maxLength={500} rows={2}
            placeholder={isAdmin ? "Why is this signup being approved? Recorded with your name." : "Anything the admin should know. Recorded with your name."}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm" />
        </div>
        <p className="text-xs text-slate-500">
          {isAdmin
            ? "Approving creates the club and its owner account. You'll then set up the subdomain and send the owner their setup email."
            : "Pre-approving does not create the club. It goes to an admin, who makes the final approval. Check the signup and its payment first."}
        </p>
        <div className="flex gap-3">
          <button
            onClick={approve}
            disabled={busy || !!slugProblem || (needsPaymentCheck && (!paymentChecked || !paymentNote.trim())) || (isAdmin && !approveText.trim())}
            className="bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            {busy ? (isAdmin ? "Approving…" : "Sending…") : isAdmin ? "Approve & create club" : "Pre-approve & send to an admin"}
          </button>
          <button
            onClick={() => setRejecting(true)}
            disabled={busy}
            className="bg-slate-700 hover:bg-slate-600 disabled:opacity-60 text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            Reject
          </button>
        </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">
            {isAdmin
              ? "This rejects the signup straight away. It is then listed under Rejected clubs on the dashboard, where it can be re-instated."
              : "This does not reject the signup yet. Your reason goes to an admin, who approves the rejection or re-instates the signup."}
          </p>
          <label htmlFor="reject-reason" className="block text-xs uppercase tracking-wide text-slate-500">Reason (for staff only, never shown to the customer)</label>
          <textarea
            id="reject-reason"
            value={reason}
            onChange={(e) => { setReason(e.target.value); setError(""); }}
            placeholder="Why is this signup being rejected? (required, recorded with your name)"
            maxLength={500}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm"
            rows={3}
          />
          <label className="flex items-start gap-2 text-sm text-slate-200">
            <input type="checkbox" className="mt-1" checked={emailCustomer} onChange={(e) => setEmailCustomer(e.target.checked)} />
            <span>Email the customer that we can&apos;t set up their account. Untick this for a test signup.</span>
          </label>
          {emailCustomer && (
            <div>
              <label htmlFor="reject-message" className="block text-xs uppercase tracking-wide text-slate-500 mb-1">Message to the customer (optional)</label>
              <textarea
                id="reject-message"
                value={customerMessage}
                onChange={(e) => setCustomerMessage(e.target.value)}
                placeholder="For example: the card you entered has been cancelled, so nothing will be taken."
                maxLength={CUSTOMER_MESSAGE_MAX}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                rows={3}
              />
              <p className="text-xs text-slate-500 mt-1">{isAdmin ? "The customer gets a short, polite email with this message in it." : "An admin sees this message when they decide, and the customer is emailed only if they approve the rejection."}</p>
            </div>
          )}
          <div className="flex gap-3">
            <button
              onClick={reject}
              disabled={busy || !reason.trim()}
              className="bg-red-700 hover:bg-red-600 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
            >
              {busy ? (isAdmin ? "Rejecting…" : "Sending…") : isAdmin ? "Confirm reject" : "Send to an admin to approve"}
            </button>
            <button
              onClick={() => setRejecting(false)}
              disabled={busy}
              className="bg-slate-700 hover:bg-slate-600 disabled:opacity-60 text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
