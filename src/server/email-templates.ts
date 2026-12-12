import type { Mail } from "@/server/mailer";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function layout(heading: string, paragraphs: string[], cta?: { label: string; url: string }): { text: string; html: string } {
  const text = [
    heading,
    "",
    ...paragraphs,
    ...(cta ? ["", `${cta.label}: ${cta.url}`] : []),
    "",
    "Gabay",
  ].join("\n");
  const html = `<!doctype html><html><body style="margin:0;background:#f3f6f6;font-family:Arial,Helvetica,sans-serif;color:#1b2b2a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td>
<p style="margin:0 0 4px;font-size:13px;color:#0f766e;font-weight:bold;letter-spacing:.04em">GABAY</p>
<h1 style="margin:0 0 16px;font-size:22px">${esc(heading)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.5">${esc(p)}</p>`).join("")}
${
  cta
    ? `<p style="margin:22px 0"><a href="${esc(cta.url)}" style="background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:15px;display:inline-block">${esc(cta.label)}</a></p>
<p style="margin:0;font-size:12px;color:#5b6b6a;word-break:break-all">Or paste this link into your browser:<br>${esc(cta.url)}</p>`
    : ""
}
</td></tr></table></td></tr></table></body></html>`;
  return { text, html };
}

export function verifyEmailMail(to: string, name: string, url: string): Mail {
  const body = layout(
    "Confirm your email",
    [
      `Hi ${name}, welcome to Gabay. Confirm this address to finish creating your account.`,
      "The link works once and expires in 24 hours. If you didn't sign up, you can ignore this email.",
    ],
    { label: "Confirm email", url }
  );
  return { to, subject: "Confirm your Gabay email", ...body };
}

export function resetPasswordMail(to: string, name: string, url: string): Mail {
  const body = layout(
    "Reset your password",
    [
      `Hi ${name}, we got a request to reset your Gabay password.`,
      "The link works once and expires in 1 hour. If you didn't ask for this, ignore this email; your password stays as it is.",
    ],
    { label: "Choose a new password", url }
  );
  return { to, subject: "Reset your Gabay password", ...body };
}

export function alreadyRegisteredMail(to: string, name: string, signInUrl: string): Mail {
  const body = layout(
    "You already have an account",
    [
      `Hi ${name}, someone tried to create a Gabay account with this email address, but you already have one.`,
      "If that was you, sign in instead. If you forgot your password, use \"Forgot password?\" on the sign-in page. If it wasn't you, no action is needed.",
    ],
    { label: "Go to sign in", url: signInUrl }
  );
  return { to, subject: "You already have a Gabay account", ...body };
}

export function passwordChangedMail(to: string, name: string): Mail {
  const body = layout("Your password was changed", [
    `Hi ${name}, the password on your Gabay account was just changed and all devices were signed out.`,
    "If this was you, nothing more to do. If it wasn't, reset your password right away from the sign-in page and consider signing in with Google.",
  ]);
  return { to, subject: "Your Gabay password was changed", ...body };
}

export function twoFactorChangedMail(to: string, name: string, enabled: boolean): Mail {
  const body = layout(enabled ? "Two-factor sign-in turned on" : "Two-factor sign-in turned off", [
    enabled
      ? `Hi ${name}, two-factor authentication was just turned on for your Gabay account. From now on, signing in with your password also needs a code from your authenticator app.`
      : `Hi ${name}, two-factor authentication was just turned off for your Gabay account. Signing in now needs only your password.`,
    "If this was you, nothing more to do. If it wasn't, reset your password right away from the sign-in page and turn two-factor back on.",
  ]);
  return {
    to,
    subject: enabled ? "Two-factor sign-in turned on for Gabay" : "Two-factor sign-in turned off for Gabay",
    ...body,
  };
}
