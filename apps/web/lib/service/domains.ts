// <slug>.<ROOT_DOMAIN> 을 Vercel 프로젝트에 붙인다.
// VERCEL_TOKEN·VERCEL_PROJECT_ID 가 없으면 아무것도 하지 않는 로컬 모드다.
import { rootDomain } from './config';

type Env = Record<string, string | undefined>;
type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export interface AttachResult {
  mode: 'local' | 'vercel';
  domain: string;
  attached: boolean;
}

export async function attachSubdomain(
  slug: string,
  opts: { env?: Env; fetch?: FetchLike } = {},
): Promise<AttachResult> {
  const env = opts.env ?? process.env;
  const domain = `${slug}.${rootDomain(env)}`;
  const token = env.VERCEL_TOKEN?.trim();
  const projectId = env.VERCEL_PROJECT_ID?.trim();
  if (!token || !projectId) return { mode: 'local', domain, attached: false };

  const teamId = env.VERCEL_TEAM_ID?.trim();
  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : '';
  const url = `https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/domains${query}`;
  const doFetch: FetchLike = opts.fetch ?? ((input, init) => fetch(input, init));
  const res = await doFetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ name: domain }),
  });
  // 409 = 이미 이 프로젝트에 붙어 있음 → 성공으로 본다.
  if (res.ok || res.status === 409) return { mode: 'vercel', domain, attached: true };
  throw new Error(`Vercel 도메인 연결 실패 (${res.status}): ${domain}`);
}
