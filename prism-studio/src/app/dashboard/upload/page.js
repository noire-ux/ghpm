'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Icon from '@/components/ui/Icon';
import { Alert, Field } from '@/components/ui/Common';
import UploadPanel from '@/components/repo/UploadPanel';
import ConnectBanner from '@/components/repo/ConnectBanner';

export default function UploadPage() {
  const [repos, setRepos] = useState(null);
  const [full, setFull] = useState('');
  const [branches, setBranches] = useState([]);
  const [branch, setBranch] = useState('');
  const [noGithub, setNoGithub] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/github/repos', { query: { per_page: 100 } })
      .then((r) => {
        setRepos(r.repos);
        if (r.repos[0]) setFull(r.repos[0].full_name);
      })
      .catch((err) => {
        if (err.code === 'NO_GITHUB') setNoGithub(true);
        else setError(err.message);
        setRepos([]);
      });
  }, []);

  const repo = repos?.find((r) => r.full_name === full);

  useEffect(() => {
    if (!repo) return;
    setBranches([]);
    api('/github/branches', { query: { owner: repo.owner, repo: repo.name } })
      .then((r) => {
        setBranches(r.branches);
        setBranch(repo.default_branch);
      })
      .catch(() => { setBranches([{ name: repo.default_branch }]); setBranch(repo.default_branch); });
  }, [repo?.full_name]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Upload & Extract</h2>
          <p>Kirim file, folder, atau ZIP ke repository Anda sebagai satu commit.</p>
        </div>
      </div>

      {noGithub && <ConnectBanner />}
      {error && <Alert type="err">{error}</Alert>}

      {!noGithub && (
        <div className="glass card-pad col" style={{ gap: 18 }}>
          <div className="grid-2">
            <Field label="Repository tujuan">
              <select className="select" value={full} onChange={(e) => setFull(e.target.value)} disabled={!repos}>
                {!repos && <option>Memuat…</option>}
                {repos?.map((r) => <option key={r.id} value={r.full_name}>{r.full_name}{r.private ? ' 🔒' : ''}</option>)}
              </select>
            </Field>
            <Field label="Branch">
              <select className="select" value={branch} onChange={(e) => setBranch(e.target.value)} disabled={!branches.length}>
                {branches.map((b) => <option key={b.name}>{b.name}</option>)}
              </select>
            </Field>
          </div>

          {repo && branch ? (
            <UploadPanel owner={repo.owner} repo={repo.name} branch={branch} />
          ) : repos && !repos.length ? (
            <Alert type="info">Belum ada repository. <Link href="/dashboard/repos" style={{ textDecoration: 'underline' }}>Buat repo dulu</Link>.</Alert>
          ) : null}

          <Alert type="info" icon="info">
            Batas: 3 MB per file (batas request Vercel). Repo kosong harus punya minimal satu commit — buat repo dengan opsi “Inisialisasi README”.
          </Alert>
        </div>
      )}
    </>
  );
}
