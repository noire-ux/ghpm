import { GitHubError } from './errors';

const API = 'https://api.github.com';

/** Encode path per segmen ("a/b c" → "a/b%20c"). */
export function encPath(p = '') {
  return String(p)
    .split('/')
    .filter((s) => s.length > 0)
    .map(encodeURIComponent)
    .join('/');
}

/**
 * Wrapper fetch ke GitHub REST API.
 * @param {string} token  Personal Access Token user
 * @param {string} path   mis. "/user/repos"
 * @param {{method?:string, body?:any, withHeaders?:boolean}} opts
 */
export async function gh(token, path, { method = 'GET', body, withHeaders = false } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'prism-studio',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    throw new GitHubError(res.status, (data && data.message) || res.statusText, data);
  }
  return withHeaders ? { data, headers: res.headers } : data;
}

/** Fetch mentah (untuk zipball) — mengembalikan Response apa adanya. */
export async function ghRaw(token, path) {
  return fetch(API + path, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'prism-studio',
    },
    redirect: 'follow',
    cache: 'no-store',
  });
}

/** Subset field repo yang dikirim ke browser. */
export function pickRepo(r) {
  return {
    id: r.id,
    name: r.name,
    full_name: r.full_name,
    owner: r.owner?.login,
    owner_avatar: r.owner?.avatar_url,
    description: r.description,
    private: r.private,
    fork: r.fork,
    archived: r.archived,
    html_url: r.html_url,
    homepage: r.homepage,
    language: r.language,
    stargazers_count: r.stargazers_count,
    forks_count: r.forks_count,
    open_issues_count: r.open_issues_count,
    default_branch: r.default_branch,
    size: r.size,
    updated_at: r.updated_at,
    pushed_at: r.pushed_at,
    created_at: r.created_at,
    permissions: r.permissions,
  };
}
