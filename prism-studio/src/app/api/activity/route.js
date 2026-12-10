import { route, json, logActivity } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

// Aktivitas terbaru milik user
export const GET = route(async ({ q, user, admin }) => {
  const limit = Math.min(100, parseInt(q('limit') || '20', 10));
  const { data } = await admin
    .from('activity_logs')
    .select('id, action, target, meta, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit);
  return json({ logs: data || [] });
});

// Catat aktivitas sisi-klien yang diizinkan (login/logout)
const ALLOWED = new Set(['login', 'logout']);
export const POST = route(async ({ body, user, admin }) => {
  const { action } = await body();
  if (ALLOWED.has(action)) await logActivity(admin, user.id, action, user.email);
  return json({ ok: true });
});
