import { route, json, needRepo } from '@/lib/server/route';
import { gh } from '@/lib/server/github';

export const dynamic = 'force-dynamic';

export const GET = route(
  async ({ q, token }) => {
    needRepo(q('owner'), q('repo'));
    const params = new URLSearchParams({ per_page: q('per_page') || '30' });
    if (q('sha')) params.set('sha', q('sha'));
    if (q('path')) params.set('path', q('path'));
    const list = await gh(token, `/repos/${q('owner')}/${q('repo')}/commits?${params}`);
    return json({
      commits: list.map((c) => ({
        sha: c.sha,
        message: c.commit?.message || '',
        author: c.commit?.author?.name || c.author?.login || '-',
        avatar: c.author?.avatar_url || null,
        date: c.commit?.author?.date,
        url: c.html_url,
      })),
    });
  },
  { github: true }
);
