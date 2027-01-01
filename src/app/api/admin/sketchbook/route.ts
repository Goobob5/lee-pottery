import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { hasDb } from '@/lib/db';
import { MAX_DOC_BYTES, deleteDoc, getDoc, isCollection, listDocs, parsePath, putDoc } from '@/lib/sketchbook';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Every sketchbook request needs the admin session, and a database to talk to. */
async function refuse(): Promise<NextResponse | null> {
  if (!(await isAdmin())) return fail('Not authorised.', 401);
  if (!hasDb()) return fail('No database connected.', 503);
  return null;
}

const NO_STORE = { headers: { 'cache-control': 'private, no-store' } };

export async function GET(request: Request): Promise<NextResponse> {
  const no = await refuse();
  if (no) return no;
  const query = new URL(request.url).searchParams;
  const collection = query.get('c');
  if (isCollection(collection)) return NextResponse.json({ docs: await listDocs(collection) }, NO_STORE);
  const at = parsePath(query.get('path'));
  if (!at) return fail('Unknown path.', 400);
  return NextResponse.json({ data: await getDoc(at.collection, at.id) }, NO_STORE);
}

export async function PUT(request: Request): Promise<NextResponse> {
  const no = await refuse();
  if (no) return no;
  const at = parsePath(new URL(request.url).searchParams.get('path'));
  if (!at) return fail('Unknown path.', 400);
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_DOC_BYTES) return fail('Too large.', 413);
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fail('Not a document.', 400);
  } catch {
    return fail('Not JSON.', 400);
  }
  await putDoc(at.collection, at.id, text);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request): Promise<NextResponse> {
  const no = await refuse();
  if (no) return no;
  const at = parsePath(new URL(request.url).searchParams.get('path'));
  if (!at) return fail('Unknown path.', 400);
  await deleteDoc(at.collection, at.id);
  return NextResponse.json({ ok: true });
}
