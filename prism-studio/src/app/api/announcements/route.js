import { route, json } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

// Pengumuman aktif untuk semua user login
export const GET = route(async ({ admin }) => {
  const { data } = await admin
    .from('announcements')
    .select('id, title, body, level, created_at')
    .eq('active', true)
    .order('created_at', { ascending: false })
    .limit(5);
  return json({ items: data || [] });
});
