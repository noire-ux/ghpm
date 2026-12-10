import { route, json, logActivity } from '@/lib/server/route';
import { HttpError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

// Daftar user + pencarian
export const GET = route(
  async ({ q, admin }) => {
    const search = q('q').trim().replace(/[%,()]/g, '');
    let query = admin
      .from('profiles')
      .select('id, email, full_name, username, role, status, created_at')
      .order('created_at', { ascending: false })
      .limit(200);
    if (search) query = query.or(`email.ilike.%${search}%,full_name.ilike.%${search}%,username.ilike.%${search}%`);
    const { data, error } = await query;
    if (error) throw new HttpError(500, error.message);

    const { data: conns } = await admin.from('github_connections').select('user_id, github_login');
    const map = Object.fromEntries((conns || []).map((c) => [c.user_id, c.github_login]));
    return json({ users: (data || []).map((u) => ({ ...u, github_login: map[u.id] || null })) });
  },
  { admin: true }
);

// Buat user baru oleh admin
export const POST = route(
  async ({ body, admin, user }) => {
    const b = await body();
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'Email tidak valid.');
    if (password.length < 8) throw new HttpError(400, 'Password minimal 8 karakter.');

    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: b.full_name || '', username: b.username || '' },
    });
    if (error) throw new HttpError(400, error.message);

    if (b.role === 'admin') await admin.from('profiles').update({ role: 'admin' }).eq('id', data.user.id);
    await logActivity(admin, user.id, 'admin.user.create', email, { role: b.role || 'user' });
    return json({ id: data.user.id }, 201);
  },
  { admin: true }
);

// Ubah role / status
export const PATCH = route(
  async ({ body, admin, user }) => {
    const b = await body();
    if (!b.id) throw new HttpError(400, 'ID user wajib diisi.');
    if (b.id === user.id) throw new HttpError(400, 'Anda tidak bisa mengubah akun Anda sendiri.');

    const patch = {};
    if (b.role !== undefined) {
      if (!['user', 'admin'].includes(b.role)) throw new HttpError(400, 'Role tidak valid.');
      patch.role = b.role;
    }
    if (b.status !== undefined) {
      if (!['active', 'suspended'].includes(b.status)) throw new HttpError(400, 'Status tidak valid.');
      patch.status = b.status;
    }
    if (!Object.keys(patch).length) throw new HttpError(400, 'Tidak ada perubahan.');

    const { data, error } = await admin.from('profiles').update(patch).eq('id', b.id).select('email').single();
    if (error) throw new HttpError(500, error.message);
    await logActivity(admin, user.id, 'admin.user.update', data.email, patch);
    return json({ ok: true });
  },
  { admin: true }
);

// Hapus user (beserta data terkait lewat cascade)
export const DELETE = route(
  async ({ q, admin, user }) => {
    const id = q('id');
    if (!id) throw new HttpError(400, 'ID user wajib diisi.');
    if (id === user.id) throw new HttpError(400, 'Anda tidak bisa menghapus akun Anda sendiri.');

    const { data: target } = await admin.from('profiles').select('email').eq('id', id).maybeSingle();
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) throw new HttpError(500, error.message);
    await logActivity(admin, user.id, 'admin.user.delete', target?.email || id);
    return json({ ok: true });
  },
  { admin: true }
);
