import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { deriveSnapshotKey } from '@/lib/crypto';
import { getShareSnapshot, recordShareRequest } from '@/lib/queries';

export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const key = deriveSnapshotKey(token);
  const snap = await getShareSnapshot(token, key);
  if (!snap) return new NextResponse('not found', { status: 404 });

  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
  await recordShareRequest(snap.tokenId, ip, 'llms-full.txt');

  return new NextResponse(snap.llmsFullTxt, {
    status: 200,
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
}
