import { route, json } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

const DAY = 86400000;

export const GET = route(
  async ({ admin }) => {
    const count = async (build) => {
      const { count } = await build(admin.from('profiles').select('id', { count: 'exact', head: true }));
      return count || 0;
    };

    const [total, admins, suspended, connected, logs24h] = await Promise.all([
      count((q) => q),
      count((q) => q.eq('role', 'admin')),
      count((q) => q.eq('status', 'suspended')),
      admin.from('github_connections').select('user_id', { count: 'exact', head: true }).then((r) => r.count || 0),
      admin
        .from('activity_logs')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - DAY).toISOString())
        .then((r) => r.count || 0),
    ]);

    // Pendaftaran 14 hari terakhir
    const since = new Date(Date.now() - 13 * DAY);
    since.setUTCHours(0, 0, 0, 0);
    const { data: recent } = await admin
      .from('profiles')
      .select('created_at')
      .gte('created_at', since.toISOString());

    const buckets = {};
    for (let i = 0; i < 14; i++) {
      const d = new Date(since.getTime() + i * DAY).toISOString().slice(0, 10);
      buckets[d] = 0;
    }
    (recent || []).forEach((r) => {
      const d = r.created_at.slice(0, 10);
      if (d in buckets) buckets[d] += 1;
    });

    const { data: latestUsers } = await admin
      .from('profiles')
      .select('id, email, full_name, role, status, created_at')
      .order('created_at', { ascending: false })
      .limit(6);

    return json({
      totals: { users: total, admins, suspended, github_connected: connected, activity_24h: logs24h },
      signups: Object.entries(buckets).map(([date, n]) => ({ date, n })),
      latest_users: latestUsers || [],
    });
  },
  { admin: true }
);
