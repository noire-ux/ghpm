import { route, json, needRepo, logActivity } from '@/lib/server/route';
import { gh, encPath } from '@/lib/server/github';
import { HttpError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

// Baca folder / file
export const GET = route(
  async ({ q, token }) => {
    needRepo(q('owner'), q('repo'));
    const ref = q('ref') ? `?ref=${encodeURIComponent(q('ref'))}` : '';
    const data = await gh(token, `/repos/${q('owner')}/${q('repo')}/contents/${encPath(q('path'))}${ref}`);
    return json({ data });
  },
  { github: true }
);

// Buat / update file
export const PUT = route(
  async ({ body, token, user, admin }) => {
    const b = await body();
    needRepo(b.owner, b.repo);
    if (!b.path) throw new HttpError(400, 'Path file wajib diisi.');

    const content =
      b.encoding === 'base64' ? String(b.content || '') : Buffer.from(String(b.content ?? ''), 'utf8').toString('base64');

    const payload = {
      message: b.message || (b.sha ? `Update ${b.path}` : `Create ${b.path}`),
      content,
    };
    if (b.branch) payload.branch = b.branch;
    if (b.sha) payload.sha = b.sha;

    const res = await gh(token, `/repos/${b.owner}/${b.repo}/contents/${encPath(b.path)}`, {
      method: 'PUT',
      body: payload,
    });
    await logActivity(admin, user.id, b.sha ? 'file.update' : 'file.create', `${b.owner}/${b.repo}:${b.path}`);
    return json({ content: res.content, commit: res.commit });
  },
  { github: true }
);

// Hapus file
export const DELETE = route(
  async ({ body, token, user, admin }) => {
    const b = await body();
    needRepo(b.owner, b.repo);
    if (!b.path || !b.sha) throw new HttpError(400, 'Path dan sha file wajib diisi.');

    const payload = { message: b.message || `Delete ${b.path}`, sha: b.sha };
    if (b.branch) payload.branch = b.branch;

    const res = await gh(token, `/repos/${b.owner}/${b.repo}/contents/${encPath(b.path)}`, {
      method: 'DELETE',
      body: payload,
    });
    await logActivity(admin, user.id, 'file.delete', `${b.owner}/${b.repo}:${b.path}`);
    return json({ commit: res.commit });
  },
  { github: true }
);
