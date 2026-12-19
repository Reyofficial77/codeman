import { NextResponse } from 'next/server';
import { getFileExtension, normalizeRelativePath } from '@/lib/backend-files';
import { getPenById } from '@/lib/db';
import { getBackendLanguage } from '@/lib/languages';
import { getServerSession, isValidPenId } from '@/lib/session-server';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; ext: string }> }
) {
  const { id, ext } = await context.params;
  if (!isValidPenId(id)) {
    return new NextResponse('Not found.', { status: 404 });
  }

  const pen = await getPenById(id);
  if (!pen) {
    return new NextResponse('Pen not found.', { status: 404 });
  }

  if (pen.visibility === 'private') {
    const session = await getServerSession();
    if (!session || session.sub !== pen.userId) {
      return new NextResponse('Private pen.', {
        status: 403,
        headers: { 'Cache-Control': 'private, no-store' },
      });
    }
  }

  let content: string;
  if (pen.kind === 'backend') {
    const url = new URL(request.url);
    const rawFileParam = url.searchParams.get('file');
    if (rawFileParam) {
      const normalized = normalizeRelativePath(rawFileParam);
      if (!normalized) {
        return new NextResponse('Not found.', { status: 404 });
      }
      const matched = pen.files.find(
        (f) => f.path.toLowerCase() === normalized.toLowerCase()
      );
      if (!matched || getFileExtension(matched.path, matched.language) !== ext) {
        return new NextResponse('Not found.', { status: 404 });
      }
      content = matched.content;
    } else {
      const matched = pen.files.find(
        (f) =>
          getFileExtension(f.path, f.language) === ext ||
          getBackendLanguage(f.language).extension === ext
      );
      if (matched) {
        content = matched.content;
      } else if (pen.language && getBackendLanguage(pen.language).extension === ext) {
        content = pen.code;
      } else {
        return new NextResponse('Not found.', { status: 404 });
      }
    }
  } else {
    if (ext !== 'html' && ext !== 'css' && ext !== 'js') {
      return new NextResponse('Not found.', { status: 404 });
    }
    content = pen[ext];
  }

  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-CodeMan-Notice': 'Raw output - not for production use',
      'Cache-Control': pen.visibility === 'public' ? 'public, max-age=60' : 'private, no-store',
    },
  });
}
