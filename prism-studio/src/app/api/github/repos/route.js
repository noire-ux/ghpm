import { route, json, logActivity } from '@/lib/server/route';
import { gh, pickRepo } from '@/lib/server/github';
import { HttpError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

// Daftar repository milik / kolaborasi user
export const GET = route(
  async ({ q, token }) => {
    const page = Math.max(1, parseInt(q('page') || '1', 10));
    const perPage = Math.min(100, Math.max(1, parseInt(q('per_page') || '100', 10)));
    const list = await gh(
      token,
      `/user/repos?per_page=${perPage}&page=${page}&sort=updated&affiliation=owner,collaborator,organization_member`
    );
    return json({ repos: list.map(pickRepo), page, per_page: perPage });
  },
  { github: true }
);

// Buat repository baru
export const POST = route(
  async ({ body, token, user, admin }) => {
    const b = await body();
    const name = String(b.name || '').trim();
    if (!/^[A-Za-z0-9._-]{1,100}$/.test(name)) {
      throw new HttpError(400, 'Nama repo hanya boleh huruf, angka, titik, strip, dan underscore.');
    }
    const payload = {
      name,
      description: String(b.description || '').slice(0, 350),
      private: !!b.private,
      auto_init: !!b.auto_init,
    };
    if (b.gitignore_template) payload.gitignore_template = String(b.gitignore_template);
    if (b.license_template) payload.license_template = String(b.license_template);

    const repo = await gh(token, '/user/repos', { method: 'POST', body: payload });
    await logActivity(admin, user.id, 'repo.create', repo.full_name, { private: repo.private });
    return json({ repo: pickRepo(repo) }, 201);
  },
  { github: true }
);
