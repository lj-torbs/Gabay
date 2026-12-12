import { NextResponse } from "next/server";
import { requireUser, route } from "@/server/http";
import { remainingBackupCodes } from "@/server/two-factor";

export const GET = route(async () => {
  const user = await requireUser();
  const backupCodesRemaining = user.twoFactor ? await remainingBackupCodes(user.id) : undefined;
  return NextResponse.json({ user: { ...user, backupCodesRemaining } });
});
