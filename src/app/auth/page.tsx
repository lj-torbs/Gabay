"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GabayMascot, type MascotMood } from "@/components/GabayMascot";
import { useGabay } from "@/lib/store";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "signup" | "verify" | "forgot";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CLAY_CARD_CLASS =
  "rounded-[28px] bg-white/95 dark:bg-dark-surface-container-low/95 border border-white/80 dark:border-dark-outline-variant shadow-[inset_0_3px_0_rgba(255,255,255,0.95),inset_0_-6px_14px_rgba(15,118,110,0.08),0_26px_55px_-14px_rgba(15,118,110,0.24),0_6px_16px_rgba(0,0,0,0.05)]";

const CLAY_INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-2xl bg-[#F2FBF9] dark:bg-dark-surface-container border border-[#D4EFEA] dark:border-dark-outline-variant shadow-[inset_0_2px_5px_rgba(15,118,110,0.07)] text-body-md transition-all duration-150 ease-out focus:outline-none focus:bg-white dark:focus:bg-dark-surface-container-high focus:border-light-primary focus-visible:ring-2 focus-visible:ring-light-primary";

const CLAY_PRIMARY_BTN_CLASS =
  "w-full py-3 rounded-2xl bg-gradient-to-b from-[#14B8A6] to-[#0F766E] text-white font-label text-label-lg shadow-[inset_0_2px_0_rgba(255,255,255,0.35),0_6px_0_0_#0B4F4A,0_12px_20px_-6px_rgba(15,118,110,0.45)] hover:brightness-105 active:translate-y-[3px] active:shadow-[inset_0_2px_0_rgba(255,255,255,0.25),0_3px_0_0_#0B4F4A,0_6px_12px_-4px_rgba(15,118,110,0.35)] transition-all duration-150 ease-out";

export default function AuthPage() {
  const router = useRouter();
  const { state, signInLocal, signUpLocal, verifyEmailLocal, signOutLocal } = useGabay();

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

  // Verify state
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Forgot state
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState<string | null>(null);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [kikoTapped, setKikoTapped] = useState(false);

  const clearAllErrors = () => {
    setLoginError(null);
    setSignupError(null);
    setVerifyError(null);
    setForgotError(null);
  };

  const mascotMood: MascotMood =
    mode === "verify" || Boolean(statusMessage) || state.auth.isSignedIn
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

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = loginEmail.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setLoginError("Please enter a valid email address.");
      return;
    }
    if (loginPassword.length < 6) {
      setLoginError("Please enter your password (at least 6 characters).");
      return;
    }
    setLoginError(null);
    signInLocal(cleanEmail);
    setStatusMessage(`Signed in locally as ${cleanEmail}.`);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
    if (signupPassword.length < 8) {
      setSignupError("Password must be at least 8 characters long.");
      return;
    }
    setSignupError(null);
    signUpLocal(cleanName, cleanEmail);
    setVerifyCode("");
    setStatusMessage(null);
    setMode("verify");
  };

  const pendingEmail =
    state.auth.pendingVerificationEmail || signupEmail.trim() || "your email";

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(verifyCode.trim())) {
      setVerifyError("Please enter the 6-digit verification code.");
      return;
    }
    setVerifyError(null);
    verifyEmailLocal(pendingEmail);
    router.push("/");
  };

  const handleDemoVerify = () => {
    setVerifyError(null);
    verifyEmailLocal(pendingEmail);
    router.push("/");
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = forgotEmail.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setForgotError("Please enter a valid email address.");
      return;
    }
    setForgotError(null);
    setStatusMessage(`Password reset link sent to ${cleanEmail}.`);
  };

  const isFlippedToSignup = mode === "signup";

  return (
    <main
      onPointerMove={handleStagePointerMove}
      onPointerLeave={resetPointer}
      className="relative min-h-screen overflow-hidden flex items-center justify-center p-gutter-base sm:p-gutter-xl bg-gradient-to-br from-[#D7FBF2] via-[#F4FDFB] to-[#FFEED6] dark:from-[#0C1716] dark:via-dark-surface dark:to-[#181B22] text-light-on-background dark:text-dark-on-background"
    >
      {/* Pastel 3D Clay Spheres in Background */}
      <div
        className="pointer-events-none absolute -top-16 -left-16 w-72 h-72 rounded-full bg-gradient-to-br from-[#99F6E4] to-[#2DD4BF] opacity-55 dark:opacity-20 shadow-[inset_-12px_-16px_28px_rgba(15,118,110,0.28),inset_10px_12px_24px_rgba(255,255,255,0.85)] animate-gabay-float"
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
              <div className="w-40 h-6 -mt-3 rounded-full bg-gradient-to-b from-[#CCFBF1] to-[#99F6E4] dark:from-dark-primary-container dark:to-dark-surface-container shadow-[inset_0_2px_0_rgba(255,255,255,0.9),0_10px_20px_-8px_rgba(15,118,110,0.35)]" />
            </div>

            {/* Floating Bottom Task Pill + Speech */}
            <div className="px-gutter-base py-gutter-sm rounded-2xl bg-[#E0F2FE] dark:bg-dark-primary-container/80 text-[#0C4A6E] dark:text-dark-on-primary-container shadow-[inset_0_2px_0_rgba(255,255,255,0.85),0_8px_16px_-8px_rgba(29,78,216,0.22)] font-body text-body-sm text-center transition-all duration-200 ease-out">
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
                          ? "bg-gradient-to-b from-[#14B8A6] to-[#0F766E] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_4px_10px_-2px_rgba(15,118,110,0.35)]"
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

                  {state.auth.isSignedIn && !statusMessage && (
                    <div className="p-gutter-sm rounded-2xl bg-[#F2FBF9] dark:bg-dark-surface-container border border-[#D4EFEA] dark:border-dark-outline-variant flex items-center justify-between gap-2">
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        Signed in as {state.settings.profile.email}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          signOutLocal();
                          setStatusMessage("Signed out locally.");
                        }}
                        className="font-label text-label-sm text-danger dark:text-dark-error hover:underline shrink-0"
                      >
                        Sign out
                      </button>
                    </div>
                  )}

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

                    <button type="submit" tabIndex={isFlippedToSignup ? -1 : 0} className={CLAY_PRIMARY_BTN_CLASS}>
                      Sign in to Gabay
                    </button>
                    <Link
                      href="/"
                      tabIndex={isFlippedToSignup ? -1 : 0}
                      className="text-center font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Continue to Dashboard →
                    </Link>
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
                          Password (8+ characters)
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

                    <button type="submit" tabIndex={isFlippedToSignup ? 0 : -1} className={CLAY_PRIMARY_BTN_CLASS}>
                      Create account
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
              /* VERIFY OR FORGOT CARD */
              <section className={cn(CLAY_CARD_CLASS, "p-gutter-xl flex flex-col gap-gutter-base animate-gabay-modal")}>
                {mode === "verify" && (
                  <form onSubmit={handleVerifySubmit} noValidate className="flex flex-col items-center text-center gap-gutter-base py-gutter-sm">
                    <span className="w-12 h-12 rounded-2xl bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container inline-flex items-center justify-center shadow-xs">
                      <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                        mark_email_read
                      </span>
                    </span>
                    <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      Check your email
                    </h1>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      We sent a 6-digit verification code to{" "}
                      <span className="font-label text-light-on-surface dark:text-dark-on-surface">
                        {pendingEmail}
                      </span>
                      .
                    </p>
                    {verifyError && (
                      <p role="alert" className="w-full p-gutter-sm rounded-2xl bg-danger-soft text-on-danger-soft font-body text-body-sm text-left">
                        {verifyError}
                      </p>
                    )}
                    <div className="w-full text-left">
                      <label htmlFor="verify-code" className="font-label text-label-md block mb-1">
                        6-digit code
                      </label>
                      <input
                        id="verify-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={verifyCode}
                        onChange={(e) => {
                          setVerifyCode(e.target.value);
                          if (verifyError) setVerifyError(null);
                        }}
                        placeholder="123456"
                        className={cn(CLAY_INPUT_CLASS, "font-mono tracking-widest text-center")}
                      />
                    </div>
                    <button type="submit" className={CLAY_PRIMARY_BTN_CLASS}>
                      Verify &amp; continue
                    </button>
                    <button
                      type="button"
                      onClick={handleDemoVerify}
                      className="w-full py-2 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                    >
                      Continue with local demo verification
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signup");
                        setVerifyError(null);
                      }}
                      className="font-label text-label-sm text-light-on-surface-variant hover:underline"
                    >
                      ← Back to sign up
                    </button>
                  </form>
                )}

                {mode === "forgot" && (
                  <form onSubmit={handleForgotSubmit} noValidate className="flex flex-col gap-gutter-base">
                    <div>
                      <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        Reset password
                      </h1>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        Enter your email to receive a password reset link.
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
                    <button type="submit" className={CLAY_PRIMARY_BTN_CLASS}>
                      Send reset link
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setForgotError(null);
                      }}
                      className="font-label text-label-sm text-light-on-surface-variant hover:underline"
                    >
                      ← Back to log in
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
