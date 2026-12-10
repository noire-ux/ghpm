import { route, json, needRepo, logActivity } from '@/lib/server/route';
import { gh, encPath } from '@/lib/server/github';
import { HttpError } from '@/lib/server/errors';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Jalankan promise berbatch agar tidak membanjiri GitHub. */
async function inBatches(items, size, fn) {
  const out = [];
  for (let i = 0; i < items.length; i += size) {
    const part = await Promise.all(items.slice(i, i + size).map(fn));
    out.push(...part);
  }
  return out;
}

async function currentHead(token, owner, repo, branch) {
  const ref = await gh(token, `/repos/${owner}/${repo}/git/ref/heads/${encPath(branch)}`);
  const commit = await gh(token, `/repos/${owner}/${repo}/git/commits/${ref.object.sha}`);
  return { commitSha: ref.object.sha, treeSha: commit.tree.sha };
}

async function commitTree(token, owner, repo, branch, head, tree, message) {
  const newTree = await gh(token, `/repos/${owner}/${repo}/git/trees`, {
    method: 'POST',
    body: { base_tree: head.treeSha, tree },
  });
  const newCommit = await gh(token, `/repos/${owner}/${repo}/git/commits`, {
    method: 'POST',
    body: { message, tree: newTree.sha, parents: [head.commitSha] },
  });
  await gh(token, `/repos/${owner}/${repo}/git/refs/heads/${encPath(branch)}`, {
    method: 'PATCH',
    body: { sha: newCommit.sha },
  });
  return newCommit;
}

/**
 * POST { action, owner, repo, ... }
 *  - blobs:      { files:[{path, content, encoding}] }  → [{path, sha}]
 *  - commit:     { branch, message, entries:[{path, sha}], deletes:[path] }
 *  - deletePath: { branch, path, message }  (hapus folder rekursif)
 */
export const POST = route(
  async ({ body, token, user, admin }) => {
    const b = await body();
    needRepo(b.owner, b.repo);
    const { owner, repo } = b;

    if (b.action === 'blobs') {
      const files = Array.isArray(b.files) ? b.files : [];
      if (!files.length) throw new HttpError(400, 'Tidak ada file.');
      const result = await inBatches(files, 6, async (f) => {
        const blob = await gh(token, `/repos/${owner}/${repo}/git/blobs`, {
          method: 'POST',
          body: { content: String(f.content ?? ''), encoding: f.encoding === 'base64' ? 'base64' : 'utf-8' },
        });
        return { path: f.path, sha: blob.sha };
      });
      return json({ blobs: result });
    }

    if (b.action === 'commit') {
      const branch = b.branch;
      if (!branch) throw new HttpError(400, 'Branch wajib diisi.');
      const entries = Array.isArray(b.entries) ? b.entries : [];
      const deletes = Array.isArray(b.deletes) ? b.deletes : [];
      if (!entries.length && !deletes.length) throw new HttpError(400, 'Tidak ada perubahan.');

      const tree = [
        ...entries.map((e) => ({ path: e.path, mode: '100644', type: 'blob', sha: e.sha })),
        ...deletes.map((p) => ({ path: p, mode: '100644', type: 'blob', sha: null })),
      ];
      const head = await currentHead(token, owner, repo, branch);
      const commit = await commitTree(token, owner, repo, branch, head, tree, b.message || 'Update via PRISM STUDIO');
      await logActivity(admin, user.id, b.kind || 'commit.push', `${owner}/${repo}`, {
        branch,
        added: entries.length,
        removed: deletes.length,
      });
      return json({ commit: { sha: commit.sha, url: commit.html_url } });
    }

    if (b.action === 'deletePath') {
      const branch = b.branch;
      const prefix = String(b.path || '').replace(/^\/+|\/+$/g, '');
      if (!branch || !prefix) throw new HttpError(400, 'Branch dan path wajib diisi.');

      const head = await currentHead(token, owner, repo, branch);
      const full = await gh(token, `/repos/${owner}/${repo}/git/trees/${head.treeSha}?recursive=1`);
      if (full.truncated) throw new HttpError(422, 'Repo terlalu besar untuk hapus folder dari sini.');

      const targets = full.tree.filter((t) => t.type === 'blob' && (t.path === prefix || t.path.startsWith(prefix + '/')));
      if (!targets.length) throw new HttpError(404, 'Folder tidak ditemukan atau kosong.');

      const tree = targets.map((t) => ({ path: t.path, mode: '100644', type: 'blob', sha: null }));
      const commit = await commitTree(token, owner, repo, branch, head, tree, b.message || `Delete ${prefix}/`);
      await logActivity(admin, user.id, 'folder.delete', `${owner}/${repo}:${prefix}`, { files: targets.length });
      return json({ deleted: targets.length, commit: { sha: commit.sha } });
    }

    throw new HttpError(400, 'Aksi tidak dikenal.');
  },
  { github: true }
);
