import { route, json, needRepo, logActivity } from '@/lib/server/route';
import { gh, encPath } from '@/lib/server/github';
import { HttpError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

export const GET = route(
  async ({ q, token }) => {
    needRepo(q('owner'), q('repo'));
    const list = await gh(token, `/repos/${q('owner')}/${q('repo')}/branches?per_page=100`);
    return json({ branches: list.map((b) => ({ name: b.name, sha: b.commit?.sha, protected: b.protected })) });
  },
  { github: true }
);

// Buat branch baru dari branch lain
export const POST = route(
  async ({ body, token, user, admin }) => {
    const b = await body();
    needRepo(b.owner, b.repo);
    const name = String(b.name || '').trim();
    if (!name || /\s|\.\.|~|\^|:|\?|\*|\[|\\/.test(name)) throw new HttpError(400, 'Nama branch tidak valid.');
    const from = b.from || 'main';

    const ref = await gh(token, `/repos/${b.owner}/${b.repo}/git/ref/heads/${encPath(from)}`);
    const created = await gh(token, `/repos/${b.owner}/${b.repo}/git/refs`, {
      method: 'POST',
      body: { ref: `refs/heads/${name}`, sha: ref.object.sha },
    });
    await logActivity(admin, user.id, 'branch.create', `${b.owner}/${b.repo}:${name}`);
    return json({ ref: created.ref }, 201);
  },
  { github: true }
);

export const DELETE = route(
  async ({ body, token, user, admin }) => {
    const b = await body();
    needRepo(b.owner, b.repo);
    if (!b.name) throw new HttpError(400, 'Nama branch wajib diisi.');
    await gh(token, `/repos/${b.owner}/${b.repo}/git/refs/heads/${encPath(b.name)}`, { method: 'DELETE' });
    await logActivity(admin, user.id, 'branch.delete', `${b.owner}/${b.repo}:${b.name}`);
    return json({ ok: true });
  },
  { github: true }
);
