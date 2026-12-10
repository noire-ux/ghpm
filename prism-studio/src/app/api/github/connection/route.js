import { route, json, logActivity } from '@/lib/server/route';
import { gh } from '@/lib/server/github';
import { encrypt, decrypt } from '@/lib/crypto';
import { HttpError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';

// Status koneksi + sisa rate limit
export const GET = route(async ({ user, admin }) => {
  const { data } = await admin
    .from('github_connections')
    .select('github_login, github_avatar, scopes, token_encrypted, updated_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!data) return json({ connected: false });

  let rate = null;
  let valid = true;
  try {
    const r = await gh(decrypt(data.token_encrypted), '/rate_limit');
    rate = r?.resources?.core || null;
  } catch (e) {
    valid = e.status !== 401;
  }

  return json({
    connected: true,
    valid,
    login: data.github_login,
    avatar: data.github_avatar,
    scopes: data.scopes,
    updated_at: data.updated_at,
    rate,
  });
});

// Simpan / ganti token
export const POST = route(async ({ body, user, admin }) => {
  const { token } = await body();
  const clean = String(token || '').trim();
  if (clean.length < 20) throw new HttpError(400, 'Token GitHub tidak valid.');

  const { data: me, headers } = await gh(clean, '/user', { withHeaders: true });
  const scopes = headers.get('x-oauth-scopes') || '';

  const { error } = await admin.from('github_connections').upsert({
    user_id: user.id,
    github_login: me.login,
    github_avatar: me.avatar_url,
    scopes,
    token_encrypted: encrypt(clean),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new HttpError(500, 'Gagal menyimpan koneksi: ' + error.message);

  await logActivity(admin, user.id, 'github.connect', me.login);
  return json({ connected: true, login: me.login, avatar: me.avatar_url, scopes });
});

// Putuskan koneksi
export const DELETE = route(async ({ user, admin }) => {
  await admin.from('github_connections').delete().eq('user_id', user.id);
  await logActivity(admin, user.id, 'github.disconnect');
  return json({ ok: true });
});
