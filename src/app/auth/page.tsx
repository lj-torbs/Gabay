"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { GabayMascot, type MascotMood } from "@/components/GabayMascot";
import { cn, hardNavigate } from "@/lib/utils";
import { signIn } from "next-auth/react";
import { startGoogleSignIn } from "@/lib/google-auth";

type AuthMode = "login" | "signup" | "forgot" | "check-email" | "two-factor";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CLAY_CARD_CLASS =
  "rounded-[28px] bg-white/95 dark:bg-dark-surface-container-low/95 border border-white/80 dark:border-dark-outline-variant shadow-[inset_0_3px_0_rgba(255,255,255,0.95),inset_0_-6px_14px_rgba(15,118,110,0.08),0_26px_55px_-14px_rgba(15,118,110,0.24),0_6px_16px_rgba(0,0,0,0.05)]";

const CLAY_INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-2xl bg-light-primary-container/25 dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shadow-[inset_0_2px_5px_rgba(15,118,110,0.07)] text-body-md transition-all duration-150 ease-out focus:outline-none focus:bg-white dark:focus:bg-dark-surface-container-high focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary";

const CLAY_PRIMARY_BTN_CLASS =
  "w-full py-3 rounded-2xl bg-gradient-to-b from-hero-glow to-light-primary text-white font-label text-label-lg shadow-[inset_0_2px_0_rgba(255,255,255,0.35),0_6px_0_0_var(--color-hero),0_12px_20px_-6px_rgba(15,118,110,0.45)] hover:brightness-105 active:translate-y-[3px] active:shadow-[inset_0_2px_0_rgba(255,255,255,0.25),0_3px_0_0_var(--color-hero),0_6px_12px_-4px_rgba(15,118,110,0.35)] transition-all duration-150 ease-out";

/** Only follow same-site paths after sign-in, never an attacker-supplied URL. */
function safeNext(): string {
  const next = new URLSearchParams(window.location.search).get("next") ?? "/";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

export default function AuthPage() {
  const [googleReady, setGoogleReady] = useState<boolean | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/google-status")
      .then((r) => r.json() as Promise<{ configured: boolean }>)
      .then((d) => !cancelled && setGoogleReady(d.configured))
      .catch(() => !cancelled && setGoogleReady(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const handleGoogle = async () => {
    setGoogleBusy(true);
    try {
      await startGoogleSignIn(safeNext());
    } finally {
      setGoogleBusy(false);
    }
  };

  const [mode, setMode] = useState<AuthMode>("login");
  const [focusedField, setFocusedField] = useState<"none" | "text" | "password">("none");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [look, setLook] = useState({ x: 0, y: 0 });

  // Log in state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Sign up state
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupError, setSignupError] = useState<string | null>(null);

  // Forgot password / email confirmation state
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorError, setTwoFactorError] = useState<string | null>(null);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [needsVerifyNote, setNeedsVerifyNote] = useState(false);
  const [resendNote, setResendNote] = useState<string | null>(null);
  const [resendWait, setResendWait] = useState(0);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [kikoTapped, setKikoTapped] = useState(false);

  useEffect(() => {
    if (resendWait <= 0) return;
    const t = setTimeout(() => setResendWait((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendWait]);

  const clearAllErrors = () => {
    setLoginError(null);
    setSignupError(null);
    setForgotError(null);
    setTwoFactorError(null);
  };

  const mascotMood: MascotMood =
    Boolean(statusMessage)
      ? "celebrate"
      : focusedField === "password"
      ? "peek"
      : focusedField === "text"
      ? "curious"
      : "idle";

  const mascotSpeech =
    kikoTapped
      ? "Hoo-hoo! Winging it with you!"
      : mascotMood === "peek"
      ? "No peeking! Your password is safe."
      : mascotMood === "celebrate"
      ? "Woohoo! Your workspace is ready!"
      : mascotMood === "curious"
      ? "Ooh, let's get you signed in!"
      : "Hi! Tap me to fly — I'm Kiko!";

  const handleStagePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setLook({
      x: Math.max(-3.5, Math.min(3.5, Number((px * 7).toFixed(2)))),
      y: Math.max(-3, Math.min(3, Number((py * 6).toFixed(2)))),
    });
    setTilt({
      rx: Number((-py * 6).toFixed(2)),
      ry: Number((px * 6).toFixed(2)),
    });
  };

  const resetPointer = () => {
    setTilt({ rx: 0, ry: 0 });
    setLook({ x: 0, y: 0 });
  };

  const signInWithPassword = async (
    email: string,
    password: string,
    code?: string
  ): Promise<"ok" | "unverified" | "two_factor" | "bad_code" | "failed"> => {
    const res = await signIn("credentials", { email, password, code: code ?? "", redirect: false });
    if (res?.code === "email_not_verified") return "unverified";
    if (res?.code === "two_factor_required") return "two_factor";
    if (res?.code === "two_factor_invalid") return "bad_code";
    return res && !res.error ? "ok" : "failed";
  };

  const handleTwoFactorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const code = twoFactorCode.trim();
    if (!code) {
      setTwoFactorError("Enter the code from your authenticator app.");
      return;
    }
    setTwoFactorError(null);
    setBusy(true);
    try {
      const result = await signInWithPassword(loginEmail.trim(), loginPassword, code);
      if (result === "ok") {
        setStatusMessage("Signed in. Opening your workspace...");
        hardNavigate(safeNext());
        return;
      }
      setTwoFactorCode("");
      setTwoFactorError(
        result === "bad_code"
          ? "That code didn't work. Wait for a fresh code from your app, or use a backup code."
          : "Too many attempts. Wait a few minutes, then sign in again."
      );
    } catch {
      setTwoFactorError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const showCheckEmail = (email: string, fromLogin: boolean) => {
    setFocusedField("none");
    setPendingEmail(email);
    setNeedsVerifyNote(fromLogin);
    setResendNote(null);
    setResendWait(fromLogin ? 0 : 30);
    setMode("check-email");
  };

  const handleResend = async () => {
    if (resendWait > 0 || busy) return;
    setBusy(true);
    setResendNote(null);
    try {
      const res = await fetch("/api/verify/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingEmail }),
      });
      if (res.ok) {
        setResendNote("If that address is waiting for confirmation, a new link is on its way.");
        setResendWait(30);
      } else {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setResendNote(body?.error ?? "Couldn't send the email. Try again later.");
      }
    } catch {
      setResendNote("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const clean = forgotEmail.trim();
    if (!EMAIL_REGEX.test(clean)) {
      setForgotError("Please enter a valid email address.");
      return;
    }
    setForgotError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: clean }),
      });
      if (res.ok) {
        setFocusedField("none");
        setForgotSent(true);
        return;
      }
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setForgotError(body?.error ?? "Couldn't send the email. Try again later.");
    } catch {
      setForgotError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanEmail = loginEmail.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setLoginError("Please enter a valid email address.");
      return;
    }
    if (loginPassword.length === 0) {
      setLoginError("Please enter your password.");
      return;
    }
    setLoginError(null);
    setBusy(true);
    try {
      const result = await signInWithPassword(cleanEmail, loginPassword);
      if (result === "ok") {
        setStatusMessage("Signed in. Opening your workspace...");
        // Full navigation so the app loads this account's data from scratch.
        hardNavigate(safeNext());
        return;
      }
      if (result === "unverified") {
        showCheckEmail(cleanEmail, true);
        return;
      }
      if (result === "two_factor") {
        setFocusedField("none");
        setTwoFactorCode("");
        setTwoFactorError(null);
        setMode("two-factor");
        return;
      }
      // Same message whether the email is unknown, the password is wrong or the
      // account is temporarily locked.
      setLoginError("Incorrect email or password, or too many attempts. Try again in a few minutes.");
    } catch {
      setLoginError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const cleanName = signupName.trim();
    const cleanEmail = signupEmail.trim();
    if (cleanName.length < 2) {
      setSignupError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setSignupError("Please enter a valid email address.");
      return;
    }
    if (signupPassword.length < 10) {
      setSignupError("Password must be at least 10 characters long.");
      return;
    }
    setSignupError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cleanName, email: cleanEmail, password: signupPassword }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setSignupError(body?.error ?? "Couldn't create the account. Try again.");
        return;
      }
      showCheckEmail(cleanEmail, false);
    } catch {
      setSignupError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const isFlippedToSignup = mode === "signup";

  return (
    <main
      onPointerMove={handleStagePointerMove}
      onPointerLeave={resetPointer}
      className="relative min-h-screen overflow-hidden flex items-center justify-center p-gutter-base sm:p-gutter-xl bg-gradient-to-br from-light-primary-container via-light-background to-[#FFEED6] dark:from-[#0C1716] dark:via-dark-surface dark:to-[#181B22] text-light-on-background dark:text-dark-on-background"
    >
      {/* Pastel 3D Clay Spheres in Background */}
      <div
        className="pointer-events-none absolute -top-16 -left-16 w-72 h-72 rounded-full bg-gradient-to-br from-hero-ring to-hero-glow opacity-55 dark:opacity-20 shadow-[inset_-12px_-16px_28px_rgba(15,118,110,0.28),inset_10px_12px_24px_rgba(255,255,255,0.85)] animate-gabay-float"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-20 -right-14 w-80 h-80 rounded-full bg-gradient-to-br from-[#FDE68A] to-[#F59E0B] opacity-50 dark:opacity-15 shadow-[inset_-12px_-16px_28px_rgba(180,83,9,0.25),inset_10px_12px_24px_rgba(255,255,255,0.85)] animate-gabay-float"
        style={{ animationDelay: "1.1s" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/4 right-1/3 w-24 h-24 rounded-full bg-gradient-to-br from-[#FBCFE8] to-[#F472B6] opacity-45 dark:opacity-15 shadow-[inset_-6px_-8px_14px_rgba(190,24,93,0.22),inset_6px_6px_12px_rgba(255,255,255,0.9)] animate-gabay-float"
        style={{ animationDelay: "0.6s" }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center [perspective:1500px]">
        {/* Left: Floating 3D Claymorphism Diorama */}
        <section className="lg:col-span-5 flex flex-col items-center gap-gutter-md animate-gabay-enter">
          <Link href="/" className="inline-flex items-center gap-gutter-sm">
            <GabayMascot mood={mascotMood} size="sm" lookX={look.x} lookY={look.y} />
            <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Gabay
            </span>
          </Link>

          <div className="relative w-full max-w-sm p-gutter-xl rounded-[32px] bg-white/80 dark:bg-dark-surface-container-low/85 backdrop-blur-md border border-white/90 dark:border-dark-outline-variant shadow-[inset_0_3px_0_rgba(255,255,255,0.95),inset_0_-8px_18px_rgba(15,118,110,0.09),0_28px_55px_-16px_rgba(15,118,110,0.24)] flex flex-col items-center gap-gutter-base [transform-style:preserve-3d]">
            {/* Floating Clay Widget Pills */}
            <div className="w-full flex items-center justify-between gap-2">
              <div className="px-3 py-1.5 rounded-2xl bg-[#DCFCE7] text-[#14532D] shadow-[inset_0_2px_0_rgba(255,255,255,0.85),0_8px_16px_-6px_rgba(21,128,61,0.28)] font-label text-label-sm flex items-center gap-1.5 -rotate-2">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  savings
                </span>
                $760 left
              </div>
              <div className="px-3 py-1.5 rounded-2xl bg-[#FEF3C7] text-[#78350F] shadow-[inset_0_2px_0_rgba(255,255,255,0.85),0_8px_16px_-6px_rgba(245,158,11,0.3)] font-label text-label-sm flex items-center gap-1.5 rotate-2">
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  local_fire_department
                </span>
                14d streak
              </div>
            </div>

            {/* 3D Mascot on Clay Pedestal */}
            <div className="relative py-2 flex flex-col items-center">
              <GabayMascot
                mood={mascotMood}
                size="lg"
                lookX={look.x}
                lookY={look.y}
                interactive
                onInteract={() => {
                  setKikoTapped(true);
                  setTimeout(() => setKikoTapped(false), 1600);
                }}
              />
              <div className="w-40 h-6 -mt-3 rounded-full bg-gradient-to-b from-light-primary-container to-hero-ring dark:from-dark-primary-container dark:to-dark-surface-container shadow-[inset_0_2px_0_rgba(255,255,255,0.9),0_10px_20px_-8px_rgba(15,118,110,0.35)]" />
            </div>

            {/* Floating Bottom Task Pill + Speech */}
            <div className="px-gutter-base py-gutter-sm rounded-2xl bg-light-primary-container dark:bg-dark-primary-container/80 text-[#0C4A6E] dark:text-dark-on-primary-container shadow-[inset_0_2px_0_rgba(255,255,255,0.85),0_8px_16px_-8px_rgba(29,78,216,0.22)] font-body text-body-sm text-center transition-all duration-200 ease-out">
              {mascotSpeech}
            </div>
          </div>
        </section>

        {/* Right: Interactive 3D Flip + Tilt Auth Card */}
        <div className="lg:col-span-7 flex flex-col items-center [perspective:1400px]">
          {/* Outer Tilt Container */}
          <div
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
            className="w-full max-w-md transition-transform duration-200 ease-out [transform-style:preserve-3d]"
          >
            {/* 2-Tab Clay Switcher (always accessible above card) */}
            {(mode === "login" || mode === "signup") && (
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mb-gutter-md grid grid-cols-2 p-1.5 rounded-full bg-white/80 dark:bg-dark-surface-container backdrop-blur-md border border-white/90 dark:border-dark-outline-variant shadow-[inset_0_2px_6px_rgba(15,118,110,0.08),0_10px_24px_-10px_rgba(15,118,110,0.2)]"
              >
                {(
                  [
                    { id: "login", label: "Log in" },
                    { id: "signup", label: "Sign up" },
                  ] as const
                ).map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setMode(tab.id);
                        setStatusMessage(null);
                        clearAllErrors();
                      }}
                      className={cn(
                        "py-2 rounded-full font-label text-label-md transition-all duration-200 ease-out active:scale-[0.97]",
                        active
                          ? "bg-gradient-to-b from-hero-glow to-light-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_10px_-2px_rgba(15,118,110,0.35)]"
                          : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* 180-degree 3D Flipping Card for Log in <-> Sign up */}
            {mode === "login" || mode === "signup" ? (
              <div
                style={{
                  transform: isFlippedToSignup ? "rotateY(180deg)" : "rotateY(0deg)",
                }}
                className="relative w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [transform-style:preserve-3d]"
              >
                {/* FRONT FACE: LOG IN */}
                <section
                  aria-hidden={isFlippedToSignup}
                  className={cn(
                    CLAY_CARD_CLASS,
                    "p-gutter-xl flex flex-col gap-gutter-base [backface-visibility:hidden]",
                    isFlippedToSignup && "pointer-events-none"
                  )}
                >
                  {statusMessage && (
                    <div
                      role="status"
                      className="p-gutter-sm rounded-2xl bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-body text-body-sm flex items-center justify-between gap-2"
                    >
                      <span>{statusMessage}</span>
                      <Link href="/" className="font-label text-label-sm underline shrink-0">
                        Open app
                      </Link>
                    </div>
                  )}

                  <div className="flex flex-col gap-gutter-xs">
                    <button
                      type="button"
                      onClick={handleGoogle}
                      disabled={!googleReady || googleBusy}
                      className="w-full py-2.5 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center gap-gutter-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
                        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
                        <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
                        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
                      </svg>
                      {googleBusy ? "Opening Google..." : "Continue with Google"}
                    </button>
                    {googleReady === false && (
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
                        Google sign-in is not set up yet. See GOOGLE_SIGNIN.md.
                      </p>
                    )}
                    <div className="flex items-center gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                      <span className="h-px flex-1 bg-light-outline-variant dark:bg-dark-outline-variant" />
                      or use email
                      <span className="h-px flex-1 bg-light-outline-variant dark:bg-dark-outline-variant" />
                    </div>
                  </div>

                  <form onSubmit={handleLoginSubmit} noValidate className="flex flex-col gap-gutter-base">
                    <div>
                      <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        Welcome back
                      </h1>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        Sign in to your personal management workspace.
                      </p>
                    </div>

                    {loginError && (
                      <p
                        role="alert"
                        className="p-gutter-sm rounded-2xl bg-danger-soft text-on-danger-soft font-body text-body-sm"
                      >
                        {loginError}
                      </p>
                    )}

                    <div className="flex flex-col gap-gutter-md">
                      <div>
                        <label htmlFor="login-email" className="font-label text-label-md block mb-1">
                          Email address
                        </label>
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          tabIndex={isFlippedToSignup ? -1 : 0}
                          value={loginEmail}
                          onFocus={() => setFocusedField("text")}
                          onBlur={() => setFocusedField("none")}
                          onChange={(e) => {
                            setLoginEmail(e.target.value);
                            if (loginError) setLoginError(null);
                          }}
                          placeholder="name@example.com"
                          className={CLAY_INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label htmlFor="login-pass" className="font-label text-label-md">
                            Password
                          </label>
                          <button
                            type="button"
                            tabIndex={isFlippedToSignup ? -1 : 0}
                            onClick={() => {
                              setMode("forgot");
                              setForgotSent(false);
                              if (!forgotEmail) setForgotEmail(loginEmail.trim());
                              setStatusMessage(null);
                              clearAllErrors();
                            }}
                            className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <input
                          id="login-pass"
                          type="password"
                          autoComplete="current-password"
                          tabIndex={isFlippedToSignup ? -1 : 0}
                          value={loginPassword}
                          onFocus={() => setFocusedField("password")}
                          onBlur={() => setFocusedField("none")}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            if (loginError) setLoginError(null);
                          }}
                          placeholder="Enter your password"
                          className={CLAY_INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <button type="submit" disabled={busy} tabIndex={isFlippedToSignup ? -1 : 0} className={cn(CLAY_PRIMARY_BTN_CLASS, "disabled:opacity-70")}>
                      {busy ? "Signing in..." : "Sign in to Gabay"}
                    </button>
                  </form>

                  <footer className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="material-symbols-outlined text-body-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                      lock
                    </span>
                    <span className="font-label text-label-sm">Your data is private and encrypted.</span>
                  </footer>
                </section>

                {/* BACK FACE: SIGN UP (rotated 180deg) */}
                <section
                  aria-hidden={!isFlippedToSignup}
                  style={{ transform: "rotateY(180deg)" }}
                  className={cn(
                    CLAY_CARD_CLASS,
                    "absolute inset-0 p-gutter-xl flex flex-col justify-between gap-gutter-base [backface-visibility:hidden]",
                    !isFlippedToSignup && "pointer-events-none"
                  )}
                >
                  <form onSubmit={handleSignupSubmit} noValidate className="flex flex-col gap-gutter-sm">
                    <div>
                      <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        Create your account
                      </h1>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        Start organizing finances, tasks, health, and spiritual habits.
                      </p>
                    </div>

                    {signupError && (
                      <p
                        role="alert"
                        className="p-gutter-sm rounded-2xl bg-danger-soft text-on-danger-soft font-body text-body-sm"
                      >
                        {signupError}
                      </p>
                    )}

                    <div className="flex flex-col gap-gutter-sm">
                      <div>
                        <label htmlFor="signup-name" className="font-label text-label-md block mb-1">
                          Full name
                        </label>
                        <input
                          id="signup-name"
                          type="text"
                          autoComplete="name"
                          tabIndex={isFlippedToSignup ? 0 : -1}
                          value={signupName}
                          onFocus={() => setFocusedField("text")}
                          onBlur={() => setFocusedField("none")}
                          onChange={(e) => {
                            setSignupName(e.target.value);
                            if (signupError) setSignupError(null);
                          }}
                          placeholder="Your name"
                          className={CLAY_INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label htmlFor="signup-email" className="font-label text-label-md block mb-1">
                          Email address
                        </label>
                        <input
                          id="signup-email"
                          type="email"
                          autoComplete="email"
                          tabIndex={isFlippedToSignup ? 0 : -1}
                          value={signupEmail}
                          onFocus={() => setFocusedField("text")}
                          onBlur={() => setFocusedField("none")}
                          onChange={(e) => {
                            setSignupEmail(e.target.value);
                            if (signupError) setSignupError(null);
                          }}
                          placeholder="name@example.com"
                          className={CLAY_INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label htmlFor="signup-password" className="font-label text-label-md block mb-1">
                          Password (10+ characters)
                        </label>
                        <input
                          id="signup-password"
                          type="password"
                          autoComplete="new-password"
                          tabIndex={isFlippedToSignup ? 0 : -1}
                          value={signupPassword}
                          onFocus={() => setFocusedField("password")}
                          onBlur={() => setFocusedField("none")}
                          onChange={(e) => {
                            setSignupPassword(e.target.value);
                            if (signupError) setSignupError(null);
                          }}
                          placeholder="Create a strong password"
                          className={CLAY_INPUT_CLASS}
                        />
                      </div>
                    </div>

                    <button type="submit" disabled={busy} tabIndex={isFlippedToSignup ? 0 : -1} className={cn(CLAY_PRIMARY_BTN_CLASS, "disabled:opacity-70")}>
                      {busy ? "Creating account..." : "Create account"}
                    </button>
                  </form>

                  <footer className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="material-symbols-outlined text-body-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                      lock
                    </span>
                    <span className="font-label text-label-sm">Your data is private and encrypted.</span>
                  </footer>
                </section>
              </div>
            ) : (
              /* FORGOT PASSWORD / CHECK EMAIL CARDS */
              <section className={cn(CLAY_CARD_CLASS, "p-gutter-xl flex flex-col gap-gutter-base animate-gabay-modal")}>
                {mode === "two-factor" ? (
                  <form onSubmit={handleTwoFactorSubmit} noValidate className="flex flex-col gap-gutter-base">
                    <div className="w-12 h-12 rounded-2xl bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                      <span className="material-symbols-outlined" aria-hidden="true">shield_lock</span>
                    </div>
                    <div>
                      <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        Two-factor code
                      </h1>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        Open your authenticator app and enter the 6-digit code for Gabay. Lost your phone? Use one of your backup codes instead.
                      </p>
                    </div>
                    {twoFactorError && (
                      <p role="alert" className="p-gutter-sm rounded-2xl bg-danger-soft text-on-danger-soft font-body text-body-sm">
                        {twoFactorError}
                      </p>
                    )}
                    <div>
                      <label htmlFor="two-factor-code" className="font-label text-label-md block mb-1">
                        Code
                      </label>
                      <input
                        id="two-factor-code"
                        type="text"
                        inputMode="text"
                        autoComplete="one-time-code"
                        autoFocus
                        maxLength={14}
                        value={twoFactorCode}
                        onChange={(e) => {
                          setTwoFactorCode(e.target.value);
                          if (twoFactorError) setTwoFactorError(null);
                        }}
                        placeholder="123456"
                        className={cn(CLAY_INPUT_CLASS, "tracking-[0.3em] text-center font-mono")}
                      />
                    </div>
                    <button type="submit" disabled={busy} className={cn(CLAY_PRIMARY_BTN_CLASS, "disabled:opacity-70")}>
                      {busy ? "Checking..." : "Verify and sign in"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setLoginPassword("");
                        setTwoFactorCode("");
                        setTwoFactorError(null);
                      }}
                      className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Back to log in
                    </button>
                  </form>
                ) : mode === "check-email" ? (
                  <div className="flex flex-col gap-gutter-base">
                    <div className="w-12 h-12 rounded-2xl bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                      <span className="material-symbols-outlined" aria-hidden="true">mark_email_unread</span>
                    </div>
                    <div>
                      <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        {needsVerifyNote ? "Confirm your email to sign in" : "Check your email"}
                      </h1>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        {needsVerifyNote
                          ? "Your password is right, but this address hasn't been confirmed yet. "
                          : "We're sending a confirmation link to "}
                        <strong className="break-all">{pendingEmail}</strong>
                        {needsVerifyNote ? ". Open the link in the email we sent, or request a new one." : ". Open it to finish creating your account. It expires in 24 hours."}
                      </p>
                      <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2">
                        Nothing yet? Check your spam folder.
                      </p>
                    </div>
                    {resendNote && (
                      <p role="status" className="p-gutter-sm rounded-2xl bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-body text-body-sm">
                        {resendNote}
                      </p>
                    )}
                    <button type="button" onClick={handleResend} disabled={busy || resendWait > 0} className={cn(CLAY_PRIMARY_BTN_CLASS, "disabled:opacity-70")}>
                      {resendWait > 0 ? `Send again in ${resendWait}s` : needsVerifyNote ? "Send a new link" : "Resend email"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setResendNote(null);
                      }}
                      className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Back to log in
                    </button>
                  </div>
                ) : forgotSent ? (
                  <div className="flex flex-col gap-gutter-base">
                    <div className="w-12 h-12 rounded-2xl bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
                      <span className="material-symbols-outlined" aria-hidden="true">forward_to_inbox</span>
                    </div>
                    <div>
                      <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        Check your email
                      </h1>
                      <p role="status" className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        If <strong className="break-all">{forgotEmail.trim()}</strong> has a Gabay account, a reset link is on its way. It works once and expires in 1 hour.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setForgotSent(false);
                      }}
                      className={CLAY_PRIMARY_BTN_CLASS}
                    >
                      Back to log in
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} noValidate className="flex flex-col gap-gutter-base">
                    <div>
                      <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        Forgot your password?
                      </h1>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        Enter your email and we&apos;ll send a link to choose a new one.
                      </p>
                    </div>
                    {forgotError && (
                      <p role="alert" className="p-gutter-sm rounded-2xl bg-danger-soft text-on-danger-soft font-body text-body-sm">
                        {forgotError}
                      </p>
                    )}
                    <div>
                      <label htmlFor="forgot-email" className="font-label text-label-md block mb-1">
                        Email address
                      </label>
                      <input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        value={forgotEmail}
                        onFocus={() => setFocusedField("text")}
                        onBlur={() => setFocusedField("none")}
                        onChange={(e) => {
                          setForgotEmail(e.target.value);
                          if (forgotError) setForgotError(null);
                        }}
                        placeholder="name@example.com"
                        className={CLAY_INPUT_CLASS}
                      />
                    </div>
                    <button type="submit" disabled={busy} className={cn(CLAY_PRIMARY_BTN_CLASS, "disabled:opacity-70")}>
                      {busy ? "Sending..." : "Send reset link"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("login")}
                      className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Back to log in
                    </button>
                  </form>
                )}

                <footer className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="material-symbols-outlined text-body-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                    lock
                  </span>
                  <span className="font-label text-label-sm">Your data is private and encrypted.</span>
                </footer>
              </section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
