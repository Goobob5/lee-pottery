import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { hasDb } from '@/lib/db';
import { emailBackup } from '@/lib/sketchbook-backup';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Run weekly by Vercel Cron (vercel.json), which sends CRON_SECRET. Nobody else may trigger it. */
export async function GET(request: Request): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret ?? ''}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return NextResponse.json({ error: 'Not authorised.' }, { status: 401 });
  }
  if (!hasDb()) return NextResponse.json({ error: 'No database connected.' }, { status: 503 });
  const result = await emailBackup();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
