import { matchPath } from 'react-router-dom';

export function isOpportunityPath(pathname: string) {
  return Boolean(
    matchPath('/opportunities', pathname) ||
      matchPath('/opportunities/:opportunityId', pathname),
  );
}

export function opportunityReturnPath(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined;
  try {
    const origin = 'https://squadforge.invalid';
    const url = new URL(value, origin);
    if (url.origin !== origin || !isOpportunityPath(url.pathname))
      return undefined;
    return url.pathname + url.search;
  } catch {
    return undefined;
  }
}

export function opportunitySignIn(destination: string) {
  return `/auth?returnTo=${encodeURIComponent(destination)}`;
}

const signupReturnKey = 'squadforge.opportunity.signup-return.v1';
const bookmarkIntentKey = 'squadforge.opportunity.bookmark-intent.v1';
const returnLifetime = 24 * 60 * 60_000;

export function bookmarkSignIn(opportunityId: string) {
  const path = `/opportunities/${encodeURIComponent(opportunityId)}`;
  try {
    const ticket = crypto.randomUUID();
    localStorage.setItem(bookmarkIntentKey, JSON.stringify({
      opportunityId, ticket, expires: Date.now() + returnLifetime,
    }));
    return opportunitySignIn(`${path}?intent=bookmark&ticket=${ticket}`);
  } catch {
    return opportunitySignIn(path);
  }
}

export function consumeBookmarkIntent(opportunityId: string, ticket: string | null) {
  if (!ticket) return false;
  try {
    const entry = JSON.parse(localStorage.getItem(bookmarkIntentKey) ?? 'null');
    if (entry?.opportunityId !== opportunityId || entry.ticket !== ticket ||
        !(Date.now() < entry.expires)) return false;
    localStorage.removeItem(bookmarkIntentKey);
    return true;
  } catch {
    return false;
  }
}

export function rememberOpportunitySignup(userId: string, destination: string) {
  const path = opportunityReturnPath(destination);
  if (!path) return;
  try {
    localStorage.setItem(
      signupReturnKey,
      JSON.stringify({ userId, path, expires: Date.now() + returnLifetime }),
    );
  } catch {
    /* Sign-in still works when browser storage is unavailable. */
  }
}

export function readOpportunitySignup(userId: string): string | undefined {
  try {
    const entry = JSON.parse(localStorage.getItem(signupReturnKey) ?? 'null');
    if (entry?.userId === userId && Date.now() < entry.expires)
      return opportunityReturnPath(entry.path);
  } catch {
    /* Ignore unavailable or invalid stored navigation. */
  }
  return undefined;
}

export function clearOpportunitySignup(userId: string) {
  try {
    const entry = JSON.parse(localStorage.getItem(signupReturnKey) ?? 'null');
    if (entry?.userId === userId) localStorage.removeItem(signupReturnKey);
  } catch {
    /* Browser storage may be unavailable. */
  }
}
