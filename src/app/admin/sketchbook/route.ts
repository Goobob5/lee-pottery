import { promises as fs } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';

/**
 * The pot sketchbook: one self-contained page, built from /sketchbook (see its
 * README). A route rather than a React page because it is a whole document of
 * its own, and must keep working unchanged outside this site.
 */
export async function GET(request: Request): Promise<Response> {
  if (!(await isAdmin())) return NextResponse.redirect(new URL('/admin/login', request.url));
  const html = await fs.readFile(path.join(process.cwd(), 'sketchbook', 'dist', 'site.html'), 'utf8');
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-cache' },
  });
}
