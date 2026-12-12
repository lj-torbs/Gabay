import { signIn } from "next-auth/react";

export function startGoogleSignIn(callbackUrl = "/"): Promise<unknown> {
  return signIn("google", { callbackUrl });
}
