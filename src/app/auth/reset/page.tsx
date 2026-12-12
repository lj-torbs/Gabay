"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AUTH_INPUT_CLASS, AUTH_PRIMARY_BTN_CLASS, AuthCardLayout } from "@/components/AuthCardLayout";

/** Landing page for the reset email. The token rides in the URL fragment. */
export default function ResetPasswordPage() {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // Read once: strict mode runs effects twice in development, and the token is
  // removed from the address bar after the first read.
  const tokenRead = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (tokenRead.current === undefined) {
      tokenRead.current = new URLSearchParams(window.location.hash.slice(1)).get("token");
      window.history.replaceState(null, "", window.location.pathname);
    }
    const t = tokenRead.current;
    queueMicrotask(() => setToken(t));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !token) return;
    if (password.length < 10) return setError("Use at least 10 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      if (res.ok) return setDone(true);
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Couldn't reset the password. Try again.");
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (token === undefined) {
    return (
      <AuthCardLayout icon="lock_reset" title="Reset your password">
        <p role="status" className="font-body text-body-md">One moment.</p>
      </AuthCardLayout>
    );
  }
  if (done) {
    return (
      <AuthCardLayout icon="check_circle" title="Password updated" tone="success">
        <p role="status" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          You were signed out everywhere. Sign in with your new password.
        </p>
        <Link href="/auth" className={AUTH_PRIMARY_BTN_CLASS}>
          Go to sign in
        </Link>
      </AuthCardLayout>
    );
  }
  if (!token) {
    return (
      <AuthCardLayout icon="link_off" title="Link not valid" tone="error">
        <p role="alert" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          This link is incomplete. Open it from the email again, or request a new one from the sign-in page.
        </p>
        <Link href="/auth" className={AUTH_PRIMARY_BTN_CLASS}>
          Back to sign in
        </Link>
      </AuthCardLayout>
    );
  }
  return (
    <AuthCardLayout icon="lock_reset" title="Choose a new password">
      <form onSubmit={submit} noValidate className="flex flex-col gap-gutter-base">
        {error && (
          <p role="alert" className="p-gutter-sm rounded-2xl bg-danger-soft text-on-danger-soft font-body text-body-sm">
            {error}
            {/expired|invalid/i.test(error) && (
              <>
                {" "}
                <Link href="/auth" className="underline">Request a new link</Link>.
              </>
            )}
          </p>
        )}
        <div>
          <label htmlFor="reset-password" className="font-label text-label-md block mb-1">
            New password (10+ characters)
          </label>
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
            className={AUTH_INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="reset-confirm" className="font-label text-label-md block mb-1">
            Confirm new password
          </label>
          <input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setError(null);
            }}
            className={AUTH_INPUT_CLASS}
          />
        </div>
        <button type="submit" disabled={busy} className={AUTH_PRIMARY_BTN_CLASS}>
          {busy ? "Saving..." : "Save new password"}
        </button>
      </form>
    </AuthCardLayout>
  );
}
