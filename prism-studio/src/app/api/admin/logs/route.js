import { route, json } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

export const GET = route(
  async ({ q, admin }) => {
    const limit = Math.min(300, parseInt(q('limit') || '100', 10));
    let query = admin
      .from('activity_logs')
      .select('id, user_id, action, target, meta, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    const action = q('action').replace(/[^\w.]/g, '');
    if (action) query = query.ilike('action', `${action}%`);

    const { data } = await query;
    const rows = data || [];

    const ids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];
    let emails = {};
    if (ids.length) {
      const { data: profs } = await admin.from('profiles').select('id, email').in('id', ids);
      emails = Object.fromEntries((profs || []).map((p) => [p.id, p.email]));
    }
    return json({ logs: rows.map((r) => ({ ...r, email: emails[r.user_id] || null })) });
  },
  { admin: true }
);
