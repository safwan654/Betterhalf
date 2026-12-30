"use client";

import { useState } from "react";
import { useGlobal } from "@/context/GlobalContext";
import { Account, CURRENCIES, currencyFor, money } from "@/lib/money";
import Sheet, { AmountInput, field, label, readAmount } from "@/components/sheet";

export function CurrencySheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { currencies, accountCurrency, setAccountCurrency, husbandName, wifeName, husbandLocation, wifeLocation } = useGlobal();
  const [picked, setPicked] = useState({
    husband: accountCurrency.husband ?? currencyFor(husbandLocation?.timezone, currencies.husband),
    wife: accountCurrency.wife ?? currencyFor(wifeLocation?.timezone, currencies.wife),
  });

  return (
    <Sheet title="Your currencies" onClose={onClose}>
      <p className="text-sm font-medium text-muted-ink">Pick the money each of you uses. We guessed from your cities.</p>
      {(["husband", "wife"] as const).map(who => (
        <label key={who} className={label}>
          {who === "husband" ? husbandName : wifeName}
          <select value={picked[who]} onChange={e => setPicked({ ...picked, [who]: e.target.value })} className={field}>
            {CURRENCIES.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
          </select>
        </label>
      ))}
      <p className="text-xs font-medium text-muted-ink">You can change this later in Settings. Amounts already saved aren&apos;t converted.</p>
      <button onClick={() => { setAccountCurrency(picked); onDone(); }} className="rounded-2xl bg-brand-600 py-3.5 text-base font-black text-white active:scale-95">Save currencies</button>
    </Sheet>
  );
}

export function BalanceSheet({ account, onClose }: { account: Account; onClose: () => void }) {
  const { currencies, liquidBalances, setAccountBalance, husbandName, wifeName } = useGlobal();
  const currency = currencies[account], current = liquidBalances[account];
  const [text, setText] = useState(current > 0 ? String(current) : "");

  return (
    <Sheet title={`${account === "husband" ? husbandName : wifeName}'s balance`} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={e => { e.preventDefault(); if (text) { setAccountBalance(account, readAmount(text)); onClose(); } }}>
        <label className={label}>
          How much is there now?
          <AmountInput currency={currency} value={text} onChange={setText} autoFocus />
        </label>
        <p className="text-xs font-medium text-muted-ink">
          Type the full amount, including money already received or spent. From now on, new entries change it by themselves.
          {current !== 0 && ` It says ${money(current, currency)} now.`}
        </p>
        <button disabled={!text} className="rounded-2xl bg-brand-600 py-3.5 text-base font-black text-white active:scale-95 disabled:opacity-40">Save balance</button>
      </form>
    </Sheet>
  );
}
