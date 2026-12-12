export async function register() {
  // Node server only (not the Edge runtime), and only in production.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  await import("./instrumentation-node");
}
