'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { actionLabel, formatDate } from '@/lib/utils';
import Icon from '@/components/ui/Icon';
import { Alert, Empty } from '@/components/ui/Common';

const FILTERS = [
  ['', 'Semua'],
  ['login', 'Login'],
  ['repo', 'Repo'],
  ['file', 'File'],
  ['upload', 'Upload'],
  ['admin', 'Admin'],
];

export default function AdminLogs() {
  const [logs, setLogs] = useState(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLogs(null);
    try {
      const r = await api('/admin/logs', { query: { action: filter, limit: 150 } });
      setLogs(r.logs);
    } catch (e) {
      setError(e.message);
      setLogs([]);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <div className="page-head">
        <div><h2>Log aktivitas</h2><p>Jejak seluruh aksi penting pengguna dan admin.</p></div>
        <button className="btn icon" onClick={load} aria-label="Muat ulang"><Icon name="refresh" size={18} /></button>
      </div>
      {error && <Alert type="err">{error}</Alert>}

      <div className="tabs" style={{ alignSelf: 'flex-start', flexWrap: 'wrap' }}>
        {FILTERS.map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}
      </div>

      <div className="glass">
        {logs === null ? (
          <div className="col" style={{ padding: 18 }}>{[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: 40 }} />)}</div>
        ) : logs.length === 0 ? (
          <Empty icon="logs" title="Belum ada log" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Target</th></tr></thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="xs muted" style={{ whiteSpace: 'nowrap' }}>{formatDate(l.created_at)}</td>
                    <td className="sm">{l.email || <span className="dim">—</span>}</td>
                    <td><span className="badge">{actionLabel(l.action)}</span></td>
                    <td className="sm muted mono ellipsis" style={{ maxWidth: 320 }}>{l.target || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
