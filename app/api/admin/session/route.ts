import { NextResponse } from "next/server";
import {
  founder,
  localWrite,
  logout,
  denied,
  privateHeaders,
} from "@/lib/security/founder";
export async function GET() {
  if (!(await founder())) return denied();
  return NextResponse.json({ role: "founder" }, { headers: privateHeaders });
}
export async function POST(req: Request) {
  const id = await founder();
  if (!id) return denied();
  if (!localWrite(req)) return denied(403);
  return logout(id);
}
