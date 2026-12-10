import { route, needRepo, logActivity } from '@/lib/server/route';
import { ghRaw, encPath } from '@/lib/server/github';
import { HttpError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Unduh repo sebagai ZIP (stream)
export const GET = route(
  async ({ q, token, user, admin }) => {
    needRepo(q('owner'), q('repo'));
    const ref = q('ref');
    const res = await ghRaw(token, `/repos/${q('owner')}/${q('repo')}/zipball${ref ? '/' + encPath(ref) : ''}`);
    if (!res.ok || !res.body) throw new HttpError(res.status === 404 ? 404 : 502, 'Gagal mengunduh ZIP dari GitHub.');

    await logActivity(admin, user.id, 'repo.download', `${q('owner')}/${q('repo')}`, { ref });
    const name = `${q('repo')}${ref ? '-' + ref.replace(/[^\w.-]/g, '_') : ''}.zip`;
    return new Response(res.body, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${name}"`,
        'Cache-Control': 'no-store',
      },
    });
  },
  { github: true }
);
