import { route, json, logActivity } from '@/lib/server/route';
import { HttpError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

export const GET = route(
  async ({ admin }) => {
    const { data } = await admin.from('announcements').select('*').order('created_at', { ascending: false }).limit(100);
    return json({ items: data || [] });
  },
  { admin: true }
);

export const POST = route(
  async ({ body, admin, user }) => {
    const b = await body();
    const title = String(b.title || '').trim();
    if (!title) throw new HttpError(400, 'Judul wajib diisi.');
    const level = ['info', 'success', 'warning'].includes(b.level) ? b.level : 'info';
    const { data, error } = await admin
      .from('announcements')
      .insert({ title, body: String(b.body || ''), level, created_by: user.id })
      .select()
      .single();
    if (error) throw new HttpError(500, error.message);
    await logActivity(admin, user.id, 'admin.announcement.create', title);
    return json({ item: data }, 201);
  },
  { admin: true }
);

export const PATCH = route(
  async ({ body, admin }) => {
    const b = await body();
    if (!b.id) throw new HttpError(400, 'ID wajib diisi.');
    const { error } = await admin.from('announcements').update({ active: !!b.active }).eq('id', b.id);
    if (error) throw new HttpError(500, error.message);
    return json({ ok: true });
  },
  { admin: true }
);

export const DELETE = route(
  async ({ q, admin, user }) => {
    if (!q('id')) throw new HttpError(400, 'ID wajib diisi.');
    const { error } = await admin.from('announcements').delete().eq('id', q('id'));
    if (error) throw new HttpError(500, error.message);
    await logActivity(admin, user.id, 'admin.announcement.delete', q('id'));
    return json({ ok: true });
  },
  { admin: true }
);
