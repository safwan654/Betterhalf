export type Person = "HUSBAND" | "WIFE";
export type Account = "husband" | "wife";

/**
 * PENDING is a bill still to pay. SPENT and SENT have happened.
 * For SENT, `allocation` is the sender and `received` is what reached the partner, in their currency.
 */
export interface FinanceTransaction {
  id: string;
  name: string;
  amount: number;
  date: string;
  type: "PENDING" | "SPENT" | "SENT";
  allocation: Person | "SHARED";
  received?: number;
  category?: string;
  /** When it started to count towards a balance */
  at?: number;
}
export interface LiquidBalances { husband: number; wife: number; }
/** When someone typed in what is really in their account */
export type BalanceSetAt = Partial<Record<Account, { at: number; date: string }>>;
export type AccountCurrency = Partial<Record<Account, string>>;

export const CURRENCIES = [
  ["AED", "AED (UAE Dirham)"], ["INR", "₹ (Indian Rupee)"], ["$", "$ (USD / AUD / CAD)"], ["€", "€ (Euro)"], ["£", "£ (British Pound)"],
  ["SAR", "SAR (Saudi Riyal)"], ["EGP", "EGP (Egyptian Pound)"], ["PKR", "PKR (Pakistani Rupee)"], ["BDT", "BDT (Bangladeshi Taka)"],
] as const;

const BY_TIMEZONE: [RegExp, string][] = [
  [/Dubai/, "AED"], [/Kolkata|Calcutta/, "INR"], [/Riyadh/, "SAR"], [/Cairo/, "EGP"], [/Karachi/, "PKR"], [/Dhaka/, "BDT"],
  [/London/, "£"], [/^Europe\/(Paris|Berlin|Madrid|Rome|Amsterdam|Brussels|Dublin|Vienna)/, "€"],
];
export const currencyFor = (timezone: string | undefined, fallback: string) =>
  BY_TIMEZONE.find(([zone]) => zone.test(timezone ?? ""))?.[1] ?? fallback;

export const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function money(amount: number, currency: string) {
  const whole = Number.isInteger(round(amount));
  const digits = Math.abs(round(amount)).toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
    minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2,
  });
  const symbol = currency === "INR" ? "₹" : currency.length > 1 ? `${currency} ` : currency;
  return `${round(amount) < 0 ? "−" : ""}${symbol}${digits}`;
}

export const accountOf = (person: Person): Account => (person === "HUSBAND" ? "husband" : "wife");
export const partnerOf = (person: Person): Person => (person === "HUSBAND" ? "WIFE" : "HUSBAND");

/** A typed-in balance already includes everything that happened before it. */
export function counts(tx: Pick<FinanceTransaction, "at" | "date">, account: Account, setAt: BalanceSetAt = {}) {
  const set = setAt[account];
  return !set || ((tx.at ?? 0) >= set.at && tx.date >= set.date);
}

function effect(list: FinanceTransaction[], setAt: BalanceSetAt): LiquidBalances {
  const total: LiquidBalances = { husband: 0, wife: 0 };
  for (const tx of list) {
    const add = (account: Account, amount: number) => { if (counts(tx, account, setAt)) total[account] += amount; };
    if (tx.type === "SENT") {
      const sender = tx.allocation as Person;
      add(accountOf(sender), -tx.amount);
      add(accountOf(partnerOf(sender)), tx.received ?? tx.amount);
    } else if (tx.type === "SPENT") {
      if (tx.allocation === "SHARED") { add("husband", -tx.amount / 2); add("wife", -tx.amount / 2); }
      else add(accountOf(tx.allocation), -tx.amount);
    }
  }
  return total;
}

/**
 * Move balances by exactly what changed between two copies of the list.
 * Replaying a saved edit changes nothing, so a retry can never count twice.
 */
export function balancesAfter(
  balances: Partial<LiquidBalances> | undefined, before: FinanceTransaction[] | undefined, after: FinanceTransaction[], setAt?: BalanceSetAt,
): LiquidBalances {
  const old = effect(before ?? [], setAt ?? {}), now = effect(after, setAt ?? {});
  return {
    husband: round((balances?.husband ?? 0) + now.husband - old.husband),
    wife: round((balances?.wife ?? 0) + now.wife - old.wife),
  };
}
