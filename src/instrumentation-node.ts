import { checkEnv } from "@/server/env";

// Only when serving production traffic: not in dev, not while building the image.
if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
  try {
    checkEnv();
  } catch (err) {
    // Next would log this and keep serving a broken app. Stop instead, so the deploy
    // visibly fails (the container exits and the platform reports it).
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
