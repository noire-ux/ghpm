import { route, json, needRepo, logActivity } from '@/lib/server/route';
import { gh, pickRepo } from '@/lib/server/github';

export const dynamic = 'force-dynamic';

// Detail repo
export const GET = route(
  async ({ q, token }) => {
    needRepo(q('owner'), q('repo'));
    const repo = await gh(token, `/repos/${q('owner')}/${q('repo')}`);
    return json({ repo: pickRepo(repo) });
  },
  { github: true }
);

// Update repo (rename, deskripsi, visibilitas, default branch, arsip)
export const PATCH = route(
  async ({ q, body, token, user, admin }) => {
    needRepo(q('owner'), q('repo'));
    const b = await body();
    const payload = {};
    for (const k of ['name', 'description', 'homepage', 'private', 'default_branch', 'archived']) {
      if (b[k] !== undefined) payload[k] = b[k];
    }
    const repo = await gh(token, `/repos/${q('owner')}/${q('repo')}`, { method: 'PATCH', body: payload });
    await logActivity(admin, user.id, 'repo.update', repo.full_name, { fields: Object.keys(payload) });
    return json({ repo: pickRepo(repo) });
  },
  { github: true }
);

// Hapus repo (butuh scope delete_repo)
export const DELETE = route(
  async ({ q, token, user, admin }) => {
    needRepo(q('owner'), q('repo'));
    await gh(token, `/repos/${q('owner')}/${q('repo')}`, { method: 'DELETE' });
    await logActivity(admin, user.id, 'repo.delete', `${q('owner')}/${q('repo')}`);
    return json({ ok: true });
  },
  { github: true }
);
