"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AUTH_PRIMARY_BTN_CLASS, AuthCardLayout } from "@/components/AuthCardLayout";

type State = { status: "working" } | { status: "done" } | { status: "failed"; message: string };

/** Landing page for the link in the verification email. The token rides in the URL fragment. */
export default function VerifyEmailPage() {
  const [state, setState] = useState<State>({ status: "working" });

  // Strict mode runs effects twice in development. The token is single-use and is
  // removed from the address bar once read, so read it and send it exactly once.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    // Keep the token out of history and the address bar once read.
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      queueMicrotask(() => setState({ status: "failed", message: "This link is incomplete. Open it from the email again." }));
      return;
    }
    fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        if (res.ok) return setState({ status: "done" });
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setState({ status: "failed", message: body?.error ?? "Couldn't confirm your email." });
      })
      .catch(() => setState({ status: "failed", message: "Couldn't reach the server. Try again." }));
  }, []);

  if (state.status === "working") {
    return (
      <AuthCardLayout icon="mark_email_read" title="Confirming your email...">
        <p role="status" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          One moment.
        </p>
      </AuthCardLayout>
    );
  }
  if (state.status === "done") {
    return (
      <AuthCardLayout icon="check_circle" title="Email confirmed" tone="success">
        <p role="status" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Your account is ready. Sign in with the email and password you chose.
        </p>
        <Link href="/auth" className={AUTH_PRIMARY_BTN_CLASS}>
          Go to sign in
        </Link>
      </AuthCardLayout>
    );
  }
  return (
    <AuthCardLayout icon="link_off" title="Link not valid" tone="error">
      <p role="alert" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {state.message} Sign in with your password and we&apos;ll offer to send a new link.
      </p>
      <Link href="/auth" className={AUTH_PRIMARY_BTN_CLASS}>
        Back to sign in
      </Link>
    </AuthCardLayout>
  );
}
