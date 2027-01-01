import type postgres from 'postgres';
import { db } from './db';

/**
 * Storage for the pot sketchbook (/admin/sketchbook). Sketches are kept as the
 * exact JSON text the page sent: the page owns their shape, described in
 * sketchbook/docs/DATA-FORMAT.md. Photos sit in the database rather than Blob
 * because Blob files are public to anyone with the link.
 */
export const COLLECTIONS = ['ideas', 'designs', 'history', 'historydata', 'meta', 'lookpicks', 'looksets'] as const;
export const MAX_DOC_BYTES = 1_000_000;
export const MAX_PHOTO_BYTES = 4_000_000;

let ready: Promise<void> | null = null;

async function open(): Promise<postgres.Sql> {
  const sql = await db();
  ready ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS sketchbook_docs (
        collection text NOT NULL,
        id text NOT NULL,
        data text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (collection, id)
      )`;
    await sql`
      CREATE TABLE IF NOT EXISTS sketchbook_photos (
        id text PRIMARY KEY,
        content_type text NOT NULL,
        bytes bytea NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
  return sql;
}

export function isCollection(name: string | null): name is string {
  return !!name && (COLLECTIONS as readonly string[]).includes(name);
}

/** `ideas/abc123` → its two parts, or null if it isn't a sketchbook path. */
export function parsePath(path: string | null): { collection: string; id: string } | null {
  const [collection, id, extra] = (path ?? '').split('/');
  if (extra !== undefined || !isCollection(collection) || !/^[\w-]{1,100}$/.test(id ?? '')) return null;
  return { collection, id };
}

export async function listDocs(collection: string): Promise<{ id: string; data: string }[]> {
  const sql = await open();
  return sql<{ id: string; data: string }[]>`
    SELECT id, data FROM sketchbook_docs WHERE collection = ${collection} ORDER BY id`;
}

export async function getDoc(collection: string, id: string): Promise<string | null> {
  const sql = await open();
  const [row] = await sql<{ data: string }[]>`
    SELECT data FROM sketchbook_docs WHERE collection = ${collection} AND id = ${id}`;
  return row?.data ?? null;
}

export async function putDoc(collection: string, id: string, data: string): Promise<void> {
  const sql = await open();
  await sql`
    INSERT INTO sketchbook_docs (collection, id, data) VALUES (${collection}, ${id}, ${data})
    ON CONFLICT (collection, id) DO UPDATE SET data = excluded.data, updated_at = now()`;
}

export async function deleteDoc(collection: string, id: string): Promise<void> {
  const sql = await open();
  await sql`DELETE FROM sketchbook_docs WHERE collection = ${collection} AND id = ${id}`;
}

export async function addPhoto(id: string, contentType: string, bytes: Buffer): Promise<void> {
  const sql = await open();
  await sql`INSERT INTO sketchbook_photos (id, content_type, bytes) VALUES (${id}, ${contentType}, ${bytes})`;
}

export async function getPhoto(id: string): Promise<{ content_type: string; bytes: Buffer } | null> {
  const sql = await open();
  const [row] = await sql<{ content_type: string; bytes: Buffer }[]>`
    SELECT content_type, bytes FROM sketchbook_photos WHERE id = ${id}`;
  return row ?? null;
}
