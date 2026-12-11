import { GITHUB_HOSTNAMES } from '../utils/constants';

export type GitHubPageType =
  | 'gist'
  | 'code'
  | 'pull-request'
  | 'issue'
  | 'discussion'
  | 'commits'
  | 'branches'
  | 'search'
  | 'settings'
  | 'notifications'
  | 'profile'
  | 'repository'
  | 'dashboard';

export function isGitHubHost(hostname: string): boolean {
  return GITHUB_HOSTNAMES.has(hostname.toLowerCase());
}

export function detectGitHubPageType(
  hostname: string,
  pathname: string,
  search = '',
): GitHubPageType {
  if (hostname.toLowerCase() === 'gist.github.com') {
    return 'gist';
  }

  const normalized = pathname.replace(/\/+$/, '') || '/';
  const segments = normalized.split('/').filter(Boolean);

  if (normalized === '/' || normalized === '/dashboard' || normalized === '/home') {
    return 'dashboard';
  }

  const first = segments[0] ?? '';

  if (first === 'search') return 'search';
  if (first === 'settings') return 'settings';
  if (first === 'notifications') return 'notifications';

  if (segments.length === 1) {
    // Reserved single-segment global routes fall back to dashboard; otherwise user/org profile.
    const globalRoutes = new Set([
      'explore',
      'trending',
      'topics',
      'collections',
      'events',
      'sponsors',
      'marketplace',
      'pricing',
      'features',
      'pulls',
      'issues',
      'codespaces',
      'stars',
    ]);
    return globalRoutes.has(first) ? 'dashboard' : 'profile';
  }

  const section = segments[2] ?? '';

  if (section === 'blob' || section === 'tree' || section === 'blame' || section === 'raw') {
    return 'code';
  }
  if (section === 'pull' || section === 'pulls' || section === 'compare') {
    return 'pull-request';
  }
  if (section === 'issues') {
    return 'issue';
  }
  if (section === 'discussions') {
    return 'discussion';
  }
  if (section === 'commit' || section === 'commits') {
    return 'commits';
  }
  if (section === 'branches' || section === 'tags' || section === 'releases') {
    return 'branches';
  }
  if (section === 'settings') {
    return 'settings';
  }
  if (section === 'search' || (search.includes('q=') && segments.length === 2)) {
    return 'search';
  }

  return 'repository';
}
