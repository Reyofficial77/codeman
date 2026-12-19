import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const RAW_PEN_PATTERN = /^\/s\/([A-Za-z0-9_-]{6,32})\.(html|css|js|py|java|cpp|c|go|rs|php|ts)$/;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const match = RAW_PEN_PATTERN.exec(pathname);
  if (match) {
    const [, id, ext] = match;
    const url = request.nextUrl.clone();
    url.pathname = `/api/raw/${id}/${ext}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/s/:path*'],
};
