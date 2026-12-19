export function normalizeGitHubUsername(value: string) {
  const username = value.trim().replace(/^@/, '').toLowerCase();
  if (!username) return undefined;
  if (!/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(username))
    throw new Error(
      'Enter a valid GitHub username (up to 39 letters, numbers or single hyphens).',
    );
  return username;
}

export function normalizeWebUrl(value: string, label: string) {
  const text = value.trim();
  if (!text) return undefined;
  let url: URL;
  try {
    url = new URL(text.includes('://') ? text : `https://${text}`);
  } catch {
    throw new Error(`Enter a valid ${label}.`);
  }
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password ||
    !url.hostname.includes('.')
  )
    throw new Error(`Enter a valid ${label} using an HTTP or HTTPS link.`);
  return url.href;
}

export function normalizeLinkedInUrl(value: string) {
  const normalized = normalizeWebUrl(value, 'LinkedIn profile URL');
  if (!normalized) return undefined;
  const url = new URL(normalized);
  const host = url.hostname.toLowerCase();
  if (
    !(host === 'linkedin.com' || host.endsWith('.linkedin.com')) ||
    !/^\/(in|pub)\/[a-z0-9_%.-]+(?:\/[^?#]*)?$/i.test(url.pathname)
  )
    throw new Error(
      'Enter a LinkedIn profile link, such as linkedin.com/in/your-name.',
    );
  url.protocol = 'https:';
  return url.href;
}
