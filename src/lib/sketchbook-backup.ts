import { gzipSync } from 'node:zlib';
import { getPhoto, listDocs, putDoc } from './sketchbook';

/**
 * A full sketchbook backup, emailed as an attachment so a copy lives outside
 * Vercel and the database. Same file the page's own "Back up everything" makes,
 * compressed, and Restore reads it as it is. Never write this anywhere public: it holds
 * unreleased designs.
 */
const MAX_ATTACHMENT = 25_000_000;

type Design = { photo?: { key?: string; id?: string } };

const parse = (text: string): Record<string, unknown> | null => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

async function collect(name: string): Promise<Record<string, Record<string, unknown>>> {
  const out: Record<string, Record<string, unknown>> = {};
  for (const { id, data } of await listDocs(name)) {
    const value = parse(data);
    if (value) out[id] = value;
  }
  return out;
}

export async function buildBackup(withPhotos = true) {
  const [ideas, designs, meta] = await Promise.all([collect('ideas'), collect('designs'), collect('meta')]);
  const photos: Record<string, string> = {};
  let missing = 0;
  if (withPhotos) {
    for (const d of Object.values(designs) as Design[]) {
      const { key, id } = d.photo ?? {};
      if (!key || photos[key]) continue;
      const photo = id ? await getPhoto(id) : null;
      if (photo) photos[key] = `data:${photo.content_type};base64,${photo.bytes.toString('base64')}`;
      else missing++;
    }
  }
  const text = JSON.stringify({
    app: 'pot-sketchbook',
    format: 1,
    saved: new Date().toISOString(),
    ideas,
    designs,
    tiles: meta.tiles?.tiles ?? {},
    photos,
  });
  return { text, sketches: Object.keys(designs).length, photos: Object.keys(photos).length, missing };
}

/** Remembers how the last run went, so the sketchbook can show it. */
async function note(result: { ok?: number; error?: string }): Promise<void> {
  const previous = (await collect('meta')).autobackup as { ok?: number } | undefined;
  await putDoc('meta', 'autobackup', JSON.stringify({ at: Date.now(), ok: result.ok ?? previous?.ok ?? 0, error: result.error ?? '' }));
}

export async function emailBackup(): Promise<{ ok: boolean; message: string }> {
  const key = process.env.RESEND_API_KEY;
  const fail = async (message: string) => {
    await note({ error: message }).catch((e) => console.error('Could not record the backup result:', e));
    return { ok: false, message };
  };
  if (!key) return fail('RESEND_API_KEY is not set in Vercel.');

  let backup = await buildBackup();
  if (!backup.sketches) return fail('There were no sketches to back up.');
  let file = gzipSync(backup.text);
  let trimmed = false;
  if (file.byteLength > MAX_ATTACHMENT) {
    backup = await buildBackup(false);
    file = gzipSync(backup.text);
    trimmed = true;
  }

  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
  const photoLine = trimmed
    ? 'The photos are too large to email. Use Back up everything in the sketchbook to keep those.'
    : `${backup.photos} photos included.${backup.missing ? ` ${backup.missing} could not be found.` : ''}`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.ORDER_NOTIFY_FROM || 'Lee Pottery <orders@leepottery.com.au>',
      to: [process.env.ORDER_NOTIFY_TO || 'richard@leepottery.com.au'],
      subject: `Pot sketchbook backup, ${day}`,
      text: `${backup.sketches} sketches. ${photoLine}\n\nTo restore: in the sketchbook choose Export, Backup and restore, Restore from a backup file, and pick this attachment. No need to unzip it.`,
      attachments: [{ filename: `pot sketchbook ${day}.json.gz`, content: file.toString('base64') }],
    }),
  }).catch((e: unknown) => e as Error);
  if (res instanceof Error) return fail('The email service could not be reached.');
  if (!res.ok) {
    console.error('Resend rejected the sketchbook backup:', res.status, await res.text());
    return fail(`The email service refused it (${res.status}).`);
  }
  await note({ ok: Date.now() });
  return { ok: true, message: `Sent ${backup.sketches} sketches.` };
}
