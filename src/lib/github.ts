import { normalizeGitHubUsername } from './profileValidation';

export interface GitHubRepository {
  id: number;
  name: string;
  description: string;
  url: string;
  languages: string[];
  pushedAt?: string;
  fork: boolean;
  latestCommit?: { message: string; date?: string; url?: string };
  commitState: 'available' | 'empty' | 'unavailable';
  languagesComplete: boolean;
}

interface PublicRepo {
  id: number;
  name: string;
  owner: string;
  description: string;
  language?: string;
  pushedAt?: string;
  fork: boolean;
}

interface GitHubSnapshot {
  username: string;
  repositories: GitHubRepository[];
  fetchedAt: number;
  warning?: string;
}

export interface GitHubResult extends GitHubSnapshot {
  source: 'live' | 'cached' | 'stale';
}

type FailureKind =
  | 'invalid'
  | 'not-found'
  | 'rate-limit'
  | 'network'
  | 'unavailable';
export class GitHubApiError extends Error {
  constructor(
    public kind: FailureKind,
    message: string,
  ) {
    super(message);
  }
}

const endpoint = 'https://api.github.com';
const cachePrefix = 'squadforge.github.v1.';
const freshFor = 5 * 60_000;
const staleFor = 7 * 24 * 60 * 60_000;
const cache = new Map<string, GitHubSnapshot>();
const repositoryLimit = 6;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function dateString(value: unknown) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
    ? value
    : undefined;
}
function safeGitHubUrl(value: unknown) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'github.com' &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function readCache(username: string): GitHubSnapshot | undefined {
  let snapshot = cache.get(username);
  if (!snapshot) {
    try {
      const raw = sessionStorage.getItem(cachePrefix + username);
      if (raw) {
        const data: unknown = JSON.parse(raw);
        if (
          record(data) &&
          data.username === username &&
          typeof data.fetchedAt === 'number' &&
          Number.isFinite(data.fetchedAt) &&
          data.fetchedAt > 0 &&
          data.fetchedAt <= Date.now() &&
          (data.warning === undefined || typeof data.warning === 'string') &&
          Array.isArray(data.repositories) &&
          data.repositories.every(
            (repo) =>
              record(repo) &&
              typeof repo.id === 'number' &&
              typeof repo.name === 'string' &&
              typeof repo.description === 'string' &&
              safeGitHubUrl(repo.url) &&
              Array.isArray(repo.languages) &&
              repo.languages.every(
                (language) => typeof language === 'string',
              ) &&
              typeof repo.fork === 'boolean' &&
              typeof repo.languagesComplete === 'boolean' &&
              ['available', 'empty', 'unavailable'].includes(
                String(repo.commitState),
              ) &&
              (repo.pushedAt === undefined ||
                Boolean(dateString(repo.pushedAt))) &&
              (repo.latestCommit === undefined ||
                (record(repo.latestCommit) &&
                  typeof repo.latestCommit.message === 'string' &&
                  (repo.latestCommit.date === undefined ||
                    Boolean(dateString(repo.latestCommit.date))) &&
                  (repo.latestCommit.url === undefined ||
                    safeGitHubUrl(repo.latestCommit.url)))),
          )
        ) {
          snapshot = data as unknown as GitHubSnapshot;
        }
      }
    } catch {
      /* Cache is optional; network loading still works. */
    }
  }
  if (!snapshot || Date.now() - snapshot.fetchedAt > staleFor) return undefined;
  return snapshot;
}

function writeCache(snapshot: GitHubSnapshot) {
  cache.set(snapshot.username, snapshot);
  try {
    sessionStorage.setItem(
      cachePrefix + snapshot.username,
      JSON.stringify(snapshot),
    );
  } catch {
    /* Cache in memory when browser storage is unavailable. */
  }
}

async function requestJson(
  path: string,
  fetcher: typeof fetch,
  signal?: AbortSignal,
  emptyCommit = false,
): Promise<unknown> {
  let response: Response;
  try {
    const timeout = AbortSignal.timeout(15_000);
    response = await fetcher(`${endpoint}${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      credentials: 'omit',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new GitHubApiError(
      'network',
      'GitHub could not be reached. Check your connection and try again.',
    );
  }
  if (emptyCommit && response.status === 409) return [];
  if (response.status === 404)
    throw new GitHubApiError(
      'not-found',
      'This GitHub username or repository could not be found. Check the username and try again.',
    );
  if (
    response.status === 429 ||
    (response.status === 403 &&
      (response.headers.get('x-ratelimit-remaining') === '0' ||
        response.headers.has('retry-after')))
  )
    throw new GitHubApiError(
      'rate-limit',
      'GitHub is temporarily rate limiting requests. Try again later.',
    );
  if (!response.ok)
    throw new GitHubApiError(
      'unavailable',
      `GitHub could not complete the request (${response.status}). Try again later.`,
    );
  try {
    return await response.json();
  } catch {
    throw new GitHubApiError(
      'unavailable',
      'GitHub returned an unreadable response. Try again.',
    );
  }
}

function parsePublicRepositories(
  value: unknown,
  username: string,
): PublicRepo[] {
  if (!Array.isArray(value))
    throw new GitHubApiError(
      'unavailable',
      'GitHub returned an unexpected repository response.',
    );
  return value
    .flatMap((item): PublicRepo[] => {
      if (
        !record(item) ||
        typeof item.id !== 'number' ||
        typeof item.name !== 'string' ||
        !item.name ||
        item.private === true ||
        (item.visibility && item.visibility !== 'public')
      )
        return [];
      const owner =
        record(item.owner) && typeof item.owner.login === 'string'
          ? item.owner.login
          : username;
      return [
        {
          id: item.id,
          name: item.name,
          owner,
          description:
            typeof item.description === 'string' ? item.description : '',
          language:
            typeof item.language === 'string' ? item.language : undefined,
          pushedAt: dateString(item.pushed_at),
          fork: item.fork === true,
        },
      ];
    })
    .slice(0, repositoryLimit);
}

function parseLanguages(value: unknown): string[] {
  if (!record(value))
    throw new GitHubApiError(
      'unavailable',
      'Repository languages could not be read.',
    );
  return Object.entries(value)
    .filter(([, size]) => typeof size === 'number' && size > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .map(([language]) => language);
}

function parseCommit(
  value: unknown,
  repoUrl: string,
): GitHubRepository['latestCommit'] {
  if (!Array.isArray(value))
    throw new GitHubApiError(
      'unavailable',
      'Repository commit activity could not be read.',
    );
  if (!value.length) return undefined;
  const first = value[0];
  if (
    !record(first) ||
    !record(first.commit) ||
    typeof first.commit.message !== 'string'
  )
    throw new GitHubApiError(
      'unavailable',
      'Repository commit activity could not be read.',
    );
  const commit = first.commit;
  const date =
    (record(commit.committer) && dateString(commit.committer.date)) ||
    (record(commit.author) && dateString(commit.author.date)) ||
    undefined;
  const sha =
    typeof first.sha === 'string' && /^[a-f0-9]{7,64}$/i.test(first.sha)
      ? first.sha
      : undefined;
  return {
    message: first.commit.message.split(/\r?\n/)[0].slice(0, 180),
    date,
    url: sha ? `${repoUrl}/commit/${sha}` : undefined,
  };
}

export async function loadPublicRepositories(
  rawUsername: string,
  options: {
    force?: boolean;
    signal?: AbortSignal;
    fetcher?: typeof fetch;
  } = {},
): Promise<GitHubResult> {
  let username: string | undefined;
  try {
    username = normalizeGitHubUsername(rawUsername);
  } catch (cause) {
    throw new GitHubApiError('invalid', (cause as Error).message);
  }
  if (!username)
    throw new GitHubApiError(
      'invalid',
      'Add a GitHub username to load repositories.',
    );
  const cached = readCache(username);
  if (cached && !options.force && Date.now() - cached.fetchedAt < freshFor)
    return { ...cached, source: 'cached' };
  const fetcher = options.fetcher ?? fetch;
  try {
    const base = parsePublicRepositories(
      await requestJson(
        `/users/${encodeURIComponent(username)}/repos?type=owner&sort=pushed&direction=desc&per_page=${repositoryLimit}`,
        fetcher,
        options.signal,
      ),
      username,
    );
    const repositories: GitHubRepository[] = [];
    let partial = false;
    let rateLimited = false;
    for (const repo of base) {
      if (options.signal?.aborted)
        throw new DOMException('Aborted', 'AbortError');
      const path = `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;
      const url = `https://github.com/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;
      const result: GitHubRepository = {
        id: repo.id,
        name: repo.name,
        description: repo.description,
        url,
        languages: repo.language ? [repo.language] : [],
        pushedAt: repo.pushedAt,
        fork: repo.fork,
        commitState: 'unavailable',
        languagesComplete: false,
      };
      if (!rateLimited) {
        const [languages, commit] = await Promise.allSettled([
          requestJson(`${path}/languages`, fetcher, options.signal).then(
            parseLanguages,
          ),
          requestJson(
            `${path}/commits?per_page=1`,
            fetcher,
            options.signal,
            true,
          ).then((value) => parseCommit(value, url)),
        ]);
        if (options.signal?.aborted)
          throw new DOMException('Aborted', 'AbortError');
        if (languages.status === 'fulfilled') {
          result.languages = languages.value.length
            ? languages.value
            : result.languages;
          result.languagesComplete = true;
        } else {
          partial = true;
          rateLimited ||=
            languages.reason instanceof GitHubApiError &&
            languages.reason.kind === 'rate-limit';
        }
        if (commit.status === 'fulfilled') {
          result.latestCommit = commit.value;
          result.commitState = commit.value ? 'available' : 'empty';
        } else {
          partial = true;
          rateLimited ||=
            commit.reason instanceof GitHubApiError &&
            commit.reason.kind === 'rate-limit';
        }
      } else partial = true;
      repositories.push(result);
    }
    const snapshot: GitHubSnapshot = {
      username,
      repositories,
      fetchedAt: Date.now(),
      warning: partial
        ? rateLimited
          ? 'Some repository details are unavailable because GitHub is rate limiting requests.'
          : 'Some repository details could not be loaded. Available repository information is shown.'
        : undefined,
    };
    writeCache(snapshot);
    return { ...snapshot, source: 'live' };
  } catch (cause) {
    if (options.signal?.aborted) throw cause;
    const error =
      cause instanceof GitHubApiError
        ? cause
        : new GitHubApiError(
            'unavailable',
            'Unable to load GitHub repositories.',
          );
    if (cached && error.kind !== 'not-found' && error.kind !== 'invalid')
      return {
        ...cached,
        source: 'stale',
        warning: `${error.message} Showing the last saved repository information.`,
      };
    throw error;
  }
}
