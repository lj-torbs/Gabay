import { connection, NextResponse } from "next/server";

// Lets the sign-in page know whether Google credentials have been added yet.
export async function GET() {
  await connection(); // read the environment per request, not once at build time
  const configured = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && process.env.AUTH_SECRET
  );
  return NextResponse.json({ configured });
}
