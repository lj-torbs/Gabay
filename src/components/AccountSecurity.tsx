"use client";

import React, { useState } from "react";
import { useGabay } from "@/lib/store";
import { cn, hardNavigate } from "@/lib/utils";
import { TwoFactorSettings } from "@/components/TwoFactorSettings";

const CARD =
  "bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md";
const INPUT =
  "w-full px-3 py-2 rounded-DEFAULT bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary";
const BTN =
  "px-gutter-base py-gutter-xs rounded-DEFAULT border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60";

async function call(url: string, method: string, body?: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, {
      method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    return { ok: false, error: data?.error ?? "Something went wrong." };
  } catch {
    return { ok: false, error: "Couldn't reach the server." };
  }
}

export function AccountSecurity() {
  const { session, signOutUser } = useGabay();
  const user = session.user;
  const [panel, setPanel] = useState<"none" | "password" | "delete">("none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [deletePassword, setDeletePassword] = useState("");

  if (!user) return null;

  const close = () => {
    setPanel("none");
    setError(null);
    setCurrent("");
    setNext("");
    setConfirmEmail("");
    setDeletePassword("");
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await call("/api/account/password", "POST", {
      currentPassword: user.hasPassword ? current : undefined,
      newPassword: next,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Couldn't change the password.");
    // Every session ended, including this one. Sign in again with the new password.
    hardNavigate("/auth");
  };

  const signOutEverywhere = async () => {
    setBusy(true);
    const res = await call("/api/account/sessions", "DELETE");
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Couldn't sign out other devices.");
    hardNavigate("/auth");
  };

  const deleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await call("/api/account", "DELETE", {
      confirmEmail,
      password: user.hasPassword ? deletePassword : undefined,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Couldn't delete the account.");
    hardNavigate("/auth");
  };

  return (
    <section id="account" className={CARD} aria-labelledby="account-heading">
      <div>
        <h2 id="account-heading" className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
          Account &amp; security
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
          Signed in as <span className="font-label">{user.email}</span>
          {user.hasPassword ? " with a password." : " with Google."} Your data is encrypted on the server.
        </p>
      </div>

      {error && panel === "none" && (
        <p role="alert" className="p-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-gutter-sm">
        <button type="button" className={BTN} onClick={() => setPanel(panel === "password" ? "none" : "password")}>
          {user.hasPassword ? "Change password" : "Set a password"}
        </button>
        <button type="button" className={BTN} disabled={busy} onClick={() => void signOutUser()}>
          Sign out
        </button>
        <button type="button" className={BTN} disabled={busy} onClick={signOutEverywhere}>
          Sign out everywhere
        </button>
        <a href="/api/account/export" download className={cn(BTN, "inline-flex items-center")}>
          Download all my data
        </a>
      </div>

      {panel === "password" && (
        <form onSubmit={changePassword} className="flex flex-col gap-gutter-sm max-w-sm" noValidate>
          {error && (
            <p role="alert" className="p-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm">
              {error}
            </p>
          )}
          {user.hasPassword && (
            <label className="font-label text-label-md flex flex-col gap-1">
              Current password
              <input type="password" autoComplete="current-password" className={INPUT} value={current} onChange={(e) => setCurrent(e.target.value)} />
            </label>
          )}
          <label className="font-label text-label-md flex flex-col gap-1">
            New password (10+ characters)
            <input type="password" autoComplete="new-password" className={INPUT} value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Saving signs you out on every device. Sign in again with the new password.
          </p>
          <div className="flex gap-gutter-sm">
            <button type="submit" disabled={busy || next.length < 10} className={cn(BTN, "bg-light-primary text-white border-transparent hover:bg-light-primary")}>
              {busy ? "Saving..." : "Save password"}
            </button>
            <button type="button" className={BTN} onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <TwoFactorSettings />

      <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
        {panel !== "delete" ? (
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Permanently delete your account and everything stored in it.
            </span>
            <button
              type="button"
              onClick={() => setPanel("delete")}
              className="px-gutter-base py-gutter-xs rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md hover:opacity-90"
            >
              Delete account
            </button>
          </div>
        ) : (
          <form onSubmit={deleteAccount} className="flex flex-col gap-gutter-sm max-w-sm" noValidate>
            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
              This can&apos;t be undone. Download your data first if you want a copy. Type your email to confirm.
            </p>
            {error && (
              <p role="alert" className="p-gutter-sm rounded-md bg-danger-soft text-on-danger-soft font-body text-body-sm">
                {error}
              </p>
            )}
            <input type="email" aria-label="Confirm your email" placeholder={user.email} className={INPUT} value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} />
            {user.hasPassword && (
              <input type="password" aria-label="Your password" autoComplete="current-password" placeholder="Your password" className={INPUT} value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} />
            )}
            <div className="flex gap-gutter-sm">
              <button type="submit" disabled={busy || !confirmEmail} className="px-gutter-base py-gutter-xs rounded-DEFAULT bg-danger text-on-danger font-label text-label-md disabled:opacity-60">
                {busy ? "Deleting..." : "Delete everything"}
              </button>
              <button type="button" className={BTN} onClick={close}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
