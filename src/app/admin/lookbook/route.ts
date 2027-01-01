import { promises as fs } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';

/**
 * The pot lookbook: one page, kept in /lookbook (see its README), whose photos
 * and data are static files under /public/pot-lookbook. Like the sketchbook it is a
 * whole document of its own, so it is a route rather than a React page.
 */
export async function GET(request: Request): Promise<Response> {
  if (!(await isAdmin())) return NextResponse.redirect(new URL('/admin/login', request.url));
  const dir = path.join(process.cwd(), 'lookbook');
  const [page, storage] = await Promise.all([
    fs.readFile(path.join(dir, 'index.html'), 'utf8'),
    fs.readFile(path.join(dir, 'site-storage.js'), 'utf8'),
  ]);
  const html = page.replace('<head>', () => `<head>\n<base href="/pot-lookbook/">\n<meta name="robots" content="noindex">`)
    .replace('<body>', () => `<body>\n<script>${storage}</script>`)
    .replace('<h1>Pot lookbook</h1>', '<h1>Pot lookbook</h1><a href="/admin" style="color:#fff">Back to admin</a>');
  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-cache' },
  });
}
