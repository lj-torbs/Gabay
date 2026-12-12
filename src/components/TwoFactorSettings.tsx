"use client";

import React, { useState } from "react";
import { useGabay } from "@/lib/store";
import { cn, hardNavigate } from "@/lib/utils";

const INPUT =
  "w-full px-3 py-2 rounded-DEFAULT bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary";
const BTN =
  "px-gutter-base py-gutter-xs rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60";
const BTN_PRIMARY = cn(BTN, "bg-light-primary text-white border-transparent hover:bg-light-primary");
const ALERT = "p-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm";

type Step = "idle" | "password" | "scan" | "codes" | "disable" | "regen";

async function post<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (res.ok && data) return { ok: true, data };
    return { ok: false, error: data?.error ?? "Something went wrong." };
  } catch {
    return { ok: false, error: "Couldn't reach the server." };
  }
}

/** Authenticator-app two-factor for password sign-in. Shown only to password accounts. */
export function TwoFactorSettings() {
  const { session, refreshSession } = useGabay();
  const user = session.user;
  const [step, setStep] = useState<Step>("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ secret: string; qrSvg: string } | null>(null);
  const [backup, setBackup] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  if (!user || !user.hasPassword) return null;

  const reset = () => {
    setStep("idle");
    setError(null);
    setPassword("");
    setCode("");
    setSetup(null);
  };

  const begin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await post<{ secret: string; qrSvg: string }>("/api/account/2fa/setup", { password });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSetup(res.data);
    setPassword("");
    setStep("scan");
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await post<{ backupCodes: string[] }>("/api/account/2fa/enable", { code });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setBackup(res.data.backupCodes);
    setSetup(null);
    setCode("");
    setStep("codes");
    void refreshSession();
  };

  const regenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await post<{ backupCodes: string[] }>("/api/account/2fa/backup-codes", { password, code });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setBackup(res.data.backupCodes);
    setPassword("");
    setCode("");
    setStep("codes");
    void refreshSession();
  };

  const disable = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await post<{ ok: true }>("/api/account/2fa/disable", { password, code });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    // Every session was ended; sign in again.
    hardNavigate("/auth");
  };

  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(backup.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy. Select the codes and copy them by hand.");
    }
  };

  const downloadCodes = () => {
    const blob = new Blob(
      [`Gabay backup codes for ${user.email}\nEach code works once.\n\n${backup.join("\n")}\n`],
      { type: "text/plain" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gabay-backup-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const remaining = user.backupCodesRemaining;

  return (
    <div id="two-factor" className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div className="min-w-0">
          <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-xs">
            Two-factor authentication
            <span
              className={cn(
                "px-2 py-0.5 rounded-full font-label text-label-sm",
                user.twoFactor ? "bg-success-soft text-on-success-soft" : "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
              )}
            >
              {user.twoFactor ? "On" : "Off"}
            </span>
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {user.twoFactor
              ? `Signing in with your password also needs a code from your authenticator app.${
                  remaining !== undefined ? ` ${remaining} backup code${remaining === 1 ? "" : "s"} left.` : ""
                }`
              : "Add a code from an authenticator app (Google Authenticator, 1Password, Authy) as a second step when signing in with your password."}
          </p>
        </div>
        {step === "idle" && (
          <div className="flex flex-wrap gap-gutter-sm">
            {user.twoFactor ? (
              <>
                <button type="button" className={BTN} onClick={() => setStep("regen")}>
                  New backup codes
                </button>
                <button type="button" className={BTN} onClick={() => setStep("disable")}>
                  Turn off
                </button>
              </>
            ) : (
              <button type="button" className={BTN_PRIMARY} onClick={() => setStep("password")}>
                Turn on
              </button>
            )}
          </div>
        )}
      </div>

      {error && step !== "idle" && (
        <p role="alert" className={ALERT}>
          {error}
        </p>
      )}

      {step === "password" && (
        <form onSubmit={begin} className="flex flex-col gap-gutter-sm max-w-sm" noValidate>
          <label className="font-label text-label-md flex flex-col gap-1">
            Confirm your password to continue
            <input type="password" autoComplete="current-password" className={INPUT} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <div className="flex gap-gutter-sm">
            <button type="submit" disabled={busy || !password} className={BTN_PRIMARY}>
              {busy ? "Starting..." : "Continue"}
            </button>
            <button type="button" className={BTN} onClick={reset}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {step === "scan" && setup && (
        <form onSubmit={confirm} className="flex flex-col gap-gutter-sm" noValidate>
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
            1. Scan this code with your authenticator app, or enter the key by hand.
          </p>
          <div className="flex flex-wrap items-center gap-gutter-md">
            {/* White tile so the code stays scannable in dark mode. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(setup.qrSvg)}`}
              alt="QR code for your authenticator app"
              width={192}
              height={192}
              className="bg-white rounded-lg p-2 border border-light-outline-variant"
            />
            <div className="min-w-0">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Setup key</p>
              <code className="font-mono text-body-sm break-all select-all">{setup.secret.match(/.{1,4}/g)?.join(" ")}</code>
            </div>
          </div>
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
            2. Enter the 6-digit code your app shows.
          </p>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={7}
            aria-label="6-digit code"
            placeholder="123456"
            className={cn(INPUT, "max-w-[12rem] tracking-[0.3em] text-center font-mono")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <div className="flex gap-gutter-sm">
            <button type="submit" disabled={busy || code.replace(/\s/g, "").length !== 6} className={BTN_PRIMARY}>
              {busy ? "Checking..." : "Turn on two-factor"}
            </button>
            <button type="button" className={BTN} onClick={reset}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {step === "codes" && (
        <div className="flex flex-col gap-gutter-sm">
          <p role="status" className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
            <strong>Save these backup codes now.</strong> Each works once if you lose your phone. They won&apos;t be shown again.
          </p>
          <ul className="grid grid-cols-2 gap-x-gutter-lg gap-y-1 p-gutter-md rounded-md bg-light-surface-container dark:bg-dark-surface-container font-mono text-body-sm max-w-xs select-all">
            {backup.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-gutter-sm">
            <button type="button" className={BTN} onClick={copyCodes}>
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" className={BTN} onClick={downloadCodes}>
              Download .txt
            </button>
            <button
              type="button"
              className={BTN_PRIMARY}
              onClick={() => {
                setBackup([]);
                reset();
              }}
            >
              I&apos;ve saved them
            </button>
          </div>
        </div>
      )}

      {(step === "disable" || step === "regen") && (
        <form onSubmit={step === "disable" ? disable : regenerate} className="flex flex-col gap-gutter-sm max-w-sm" noValidate>
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
            {step === "disable"
              ? "Turning this off ends every session and sends a notice to your email."
              : "This replaces all your backup codes. The old ones stop working."}
          </p>
          <input type="password" aria-label="Your password" autoComplete="current-password" placeholder="Your password" className={INPUT} value={password} onChange={(e) => setPassword(e.target.value)} />
          <input aria-label="Authenticator or backup code" autoComplete="one-time-code" placeholder="Code from your app (or a backup code)" className={INPUT} value={code} onChange={(e) => setCode(e.target.value)} />
          <div className="flex gap-gutter-sm">
            <button type="submit" disabled={busy || !password || !code} className={step === "disable" ? "px-gutter-base py-gutter-xs rounded-DEFAULT bg-danger text-on-danger font-label text-label-md disabled:opacity-60" : BTN_PRIMARY}>
              {busy ? "Working..." : step === "disable" ? "Turn off two-factor" : "Generate new codes"}
            </button>
            <button type="button" className={BTN} onClick={reset}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
