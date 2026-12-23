"use client";

import { useState } from "react";
import { useGlobal } from "@/context/GlobalContext";
import { accountError, createInvite } from "@/lib/account";

export default function InvitePartner() {
  const { householdId, activeUser, husbandName, wifeName } = useGlobal();
  const [code, setCode] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const partner = activeUser === "HUSBAND" ? wifeName : husbandName;
  const readable = code?.match(/.{4}/g)?.join("-");

  const create = async () => {
    if (!householdId) return;
    setMessage(null);
    try {
      setCode(await createInvite(householdId, activeUser === "HUSBAND" ? "WIFE" : "HUSBAND"));
    } catch (error) {
      setMessage(accountError(error));
    }
  };

  return (
    <section className="glass-panel flex flex-col gap-3 rounded-3xl p-5">
      <h3 className="text-sm font-bold text-ink">Invite {partner}</h3>
      <p className="text-xs font-medium text-muted-ink">
        They create their own account, choose &ldquo;Join with an invite code&rdquo; and enter this. It works once and lasts 7 days.
      </p>
      {code ? (
        <>
          <p className="select-all rounded-xl bg-sunk py-3 text-center text-lg font-bold tracking-wider text-ink">{readable}</p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Join me on BetterHalf: ${window.location.origin}\nInvite code: ${readable}`)}`}
            target="_blank" rel="noreferrer"
            className="rounded-xl bg-brand-600 py-3 text-center text-xs font-bold text-white hover:bg-brand-700"
          >
            Send on WhatsApp
          </a>
        </>
      ) : (
        <button onClick={create} className="rounded-xl bg-brand-600 py-3 text-xs font-bold text-white hover:bg-brand-700">Create invite code</button>
      )}
      {message && <p role="alert" className="text-xs font-semibold text-rose-600">{message}</p>}
    </section>
  );
}
