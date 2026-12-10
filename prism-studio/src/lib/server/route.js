import { NextResponse } from 'next/server';
import { getAdmin } from '../supabase/admin';
import { decrypt } from '../crypto';
import { HttpError, GitHubError, friendlyGitHub } from './errors';

export const json = (data, status = 200) => NextResponse.json(data, { status });

/** Validasi Bearer token Supabase + muat profile. */
export async function authenticate(request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Sesi tidak ditemukan. Silakan login kembali.');

  const admin = getAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, 'Sesi kedaluwarsa. Silakan login kembali.');

  const { data: profile } = await admin.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
  if (!profile) throw new HttpError(403, 'Profil tidak ditemukan.');
  if (profile.status !== 'active') throw new HttpError(403, 'Akun Anda ditangguhkan. Hubungi admin.');

  return { user: data.user, profile, admin };
}

async function loadGithubToken(admin, userId) {
  const { data } = await admin.from('github_connections').select('token_encrypted').eq('user_id', userId).maybeSingle();
  if (!data) {
    throw new HttpError(412, 'Akun GitHub belum terhubung. Tambahkan token di Pengaturan.', 'NO_GITHUB');
  }
  return decrypt(data.token_encrypted);
}

/**
 * Pembungkus route handler.
 * handler menerima { request, user, profile, admin, token?, body() }
 */
export function route(handler, { github = false, admin: requireAdmin = false } = {}) {
  return async (request) => {
    try {
      const auth = await authenticate(request);
      if (requireAdmin && auth.profile.role !== 'admin') {
        throw new HttpError(403, 'Hanya admin yang dapat mengakses ini.');
      }
      const token = github ? await loadGithubToken(auth.admin, auth.user.id) : undefined;
      const url = new URL(request.url);
      const q = (k) => url.searchParams.get(k) || '';
      const body = async () => {
        try {
          return await request.json();
        } catch {
          return {};
        }
      };
      return await handler({ request, url, q, body, token, ...auth });
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message, code: err.code }, err.status);
      if (err instanceof GitHubError) {
        const status = [401, 403, 404, 409, 422].includes(err.status) ? err.status : 502;
        return json({ error: friendlyGitHub(err), code: 'GITHUB_ERROR' }, status);
      }
      console.error('[api]', err);
      return json({ error: err?.message || 'Terjadi kesalahan pada server.' }, 500);
    }
  };
}

/** Wajib ada parameter owner & repo yang valid. */
export function needRepo(owner, repo) {
  const ok = (s) => /^[A-Za-z0-9._-]+$/.test(s || '');
  if (!ok(owner) || !ok(repo)) throw new HttpError(400, 'Parameter owner/repo tidak valid.');
}

/** Catat aktivitas (tidak pernah melempar error). */
export async function logActivity(admin, userId, action, target = null, meta = {}) {
  try {
    await admin.from('activity_logs').insert({ user_id: userId, action, target, meta });
  } catch (e) {
    console.error('[log]', e);
  }
}
