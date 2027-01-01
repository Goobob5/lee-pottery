import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { hasDb } from '@/lib/db';
import { MAX_PHOTO_BYTES, addPhoto, getPhoto } from '@/lib/sketchbook';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context): Promise<Response> {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not authorised.' }, { status: 401 });
  const { id } = await params;
  const photo = hasDb() ? await getPhoto(id) : null;
  if (!photo) return NextResponse.json({ error: 'No such photo.' }, { status: 404 });
  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      'content-type': photo.content_type,
      'cache-control': 'private, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}

/** POST to /photo/new — the id is chosen here, never by the caller. */
export async function POST(request: Request, { params }: Context): Promise<NextResponse> {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Not authorised.' }, { status: 401 });
  if (!hasDb()) return NextResponse.json({ error: 'No database connected.' }, { status: 503 });
  if ((await params).id !== 'new') return NextResponse.json({ error: 'Unknown path.' }, { status: 404 });
  const type = request.headers.get('content-type') ?? '';
  if (!TYPES.includes(type)) return NextResponse.json({ error: 'Not a photo.' }, { status: 415 });
  const bytes = Buffer.from(await request.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_PHOTO_BYTES) {
    return NextResponse.json({ error: 'Too large.' }, { status: 413 });
  }
  const id = randomUUID();
  await addPhoto(id, type, bytes);
  return NextResponse.json({ id });
}
