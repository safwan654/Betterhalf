"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { useGlobal } from "@/context/GlobalContext";
import {
  accountError, joinHousehold, loadMembership, moveHousehold, resetPassword, signIn, signUp, startHousehold, Role,
} from "@/lib/account";

const input = "w-full rounded-xl border border-line bg-sunk px-4 py-3 text-base font-medium text-ink placeholder:text-muted-ink focus:border-brand-500 focus:outline-none";
const primary = "w-full rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-50";
const choice = (on: boolean) =>
  `rounded-xl border px-3 py-3 text-sm font-bold transition-colors ${on ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line text-muted-ink hover:border-brand-300"}`;

type Start = "NEW" | "INVITE" | "PIN";

export default function Login() {
  const { isAuthenticated, uid, legacy, enterHousehold, logout } = useGlobal();
  const router = useRouter();

  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [start, setStart] = useState<Start>("NEW");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isAuthenticated) router.replace("/");
  }, [isAuthenticated, router]);

  // Someone who used a PIN on this phone is most likely here to move their data
  useEffect(() => {
    if (!legacy) return;
    setCreating(true);
    setStart("PIN");
    setRole(legacy.role);
    setCode(legacy.pin);
  }, [legacy]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage(accountError(error));
    }
    setBusy(false);
  };

  const submitAccount = (e: React.FormEvent) => {
    e.preventDefault();
    run(() => (creating ? signUp(email, password) : signIn(email, password)));
  };

  const submitReset = () => {
    if (!email.trim()) return setMessage("Enter your email first, then tap this again.");
    run(async () => {
      await resetPassword(email);
      setMessage("If that email has an account, a reset link is on its way.");
    });
  };

  const submitHousehold = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    run(async () => {
      // A bad connection at sign-in can land someone here who already has a household
      const existing = await loadMembership(uid);
      if (existing) return enterHousehold(existing);
      if (start === "INVITE") {
        const { movedFromPin, ...membership } = await joinHousehold(uid, code);
        enterHousehold(membership, movedFromPin);
        return;
      }
      if (!role) throw new Error("Choose whether you're the husband or the wife.");
      if (start === "PIN") enterHousehold(await moveHousehold(uid, role, code.trim()), code.trim());
      else enterHousehold(await startHousehold(uid, role));
    });
  };

  const pickStart = (next: Start) => {
    setStart(next);
    setCode(next === "PIN" ? legacy?.pin ?? "" : "");
    setMessage(null);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-3xl border border-line bg-surface p-6">
        <div className="flex flex-col gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600">
            <Heart className="h-6 w-6 fill-current text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            {uid ? "Set up your household" : creating ? "Create your account" : "Welcome back"}
          </h1>
          <p className="text-sm font-medium text-muted-ink">
            {uid
              ? "One of you starts or moves the household. The other joins with an invite code."
              : legacy
              ? "BetterHalf now uses private accounts instead of a PIN. Create one and your data moves with you."
              : "Prayers, plans and little notes, shared by just the two of you."}
          </p>
        </div>

        {!uid ? (
          <form onSubmit={submitAccount} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
              Email
              <input className={input} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
              Password
              <input
                className={input} type="password" required minLength={6}
                autoComplete={creating ? "new-password" : "current-password"}
                value={password} onChange={e => setPassword(e.target.value)}
              />
            </label>
            {message && <p role="alert" className="text-xs font-semibold text-rose-600">{message}</p>}
            <button className={`${primary} mt-2`} disabled={busy}>{busy ? "Please wait..." : creating ? "Create account" : "Sign in"}</button>
            <div className="flex items-center justify-between text-xs font-semibold text-brand-600">
              <button type="button" className="py-2" onClick={() => { setCreating(!creating); setMessage(null); }}>
                {creating ? "I already have an account" : "Create an account"}
              </button>
              {!creating && <button type="button" className="py-2" onClick={submitReset}>Forgot password?</button>}
            </div>
          </form>
        ) : (
          <form onSubmit={submitHousehold} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <button type="button" className={choice(start === "NEW")} onClick={() => pickStart("NEW")}>Start a new household</button>
              <button type="button" className={choice(start === "INVITE")} onClick={() => pickStart("INVITE")}>Join with an invite code</button>
              <button type="button" className={choice(start === "PIN")} onClick={() => pickStart("PIN")}>Move my old PIN household</button>
            </div>
            {start !== "NEW" && (
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
                {start === "PIN" ? "Your old PIN" : "Invite code"}
                <input
                  className={input} required autoComplete="off" value={code} onChange={e => setCode(e.target.value)}
                  type={start === "PIN" ? "password" : "text"} maxLength={start === "PIN" ? 4 : undefined}
                  inputMode={start === "PIN" ? "numeric" : "text"} autoCapitalize="characters"
                />
              </label>
            )}
            {start !== "INVITE" && (
              <fieldset className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
                <legend className="mb-1.5">I am the</legend>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className={choice(role === "HUSBAND")} onClick={() => setRole("HUSBAND")}>Husband</button>
                  <button type="button" className={choice(role === "WIFE")} onClick={() => setRole("WIFE")}>Wife</button>
                </div>
              </fieldset>
            )}
            {message && <p role="alert" className="text-xs font-semibold text-rose-600">{message}</p>}
            <button className={primary} disabled={busy}>
              {busy ? "Please wait..." : start === "NEW" ? "Start household" : start === "INVITE" ? "Join household" : "Move household"}
            </button>
            <button type="button" className="py-1 text-xs font-semibold text-muted-ink" onClick={logout}>Use a different account</button>
          </form>
        )}
      </div>
    </div>
  );
}
