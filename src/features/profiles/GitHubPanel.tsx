import { useEffect, useState } from 'react';
import {
  ExternalLink,
  GitBranch,
  GitCommit,
  Github,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import {
  Card,
  EmptyState,
  LoadingSkeleton,
  SkillChip,
} from '../../components/ui/Display';
import { skillCategory } from '../../data/recruitmentCatalog';
import { loadPublicRepositories } from '../../lib/github';
import type { GitHubRepository, GitHubResult } from '../../lib/github';

function prettyDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function RepositoryCard({ repo }: { repo: GitHubRepository }) {
  return (
    <article className="github-repository-card">
      <div className="github-repo-header">
        <span className="github-repo-icon">
          <GitBranch size={22} />
        </span>
        <div>
          <a href={repo.url} target="_blank" rel="noopener noreferrer">
            <h3>
              {repo.name} <ExternalLink size={14} />
            </h3>
          </a>
          {repo.fork && <span className="github-fork-badge">Fork</span>}
        </div>
      </div>
      <p>{repo.description || 'No repository description.'}</p>
      <div className="github-repo-languages">
        <h4>
          {repo.languagesComplete
            ? 'Languages'
            : 'Available language information'}
        </h4>
        {repo.languages.length ? (
          <div className="chip-row">
            {repo.languages.map((language) => (
              <SkillChip key={language} category={skillCategory(language)}>
                {language}
              </SkillChip>
            ))}
          </div>
        ) : (
          <p>No language information available.</p>
        )}
      </div>
      <div className="github-activity">
        <h4>
          <GitCommit size={15} /> Repository activity
        </h4>
        {repo.pushedAt && <p>Last push: {prettyDate(repo.pushedAt)}</p>}
        {repo.latestCommit ? (
          <>
            <p>
              Latest default-branch commit
              {repo.latestCommit.date
                ? ` · ${prettyDate(repo.latestCommit.date)}`
                : ''}
            </p>
            {repo.latestCommit.url ? (
              <a
                className="github-commit-link"
                href={repo.latestCommit.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {repo.latestCommit.message || 'View commit'}{' '}
                <ExternalLink size={12} />
              </a>
            ) : (
              <span className="github-commit-link">
                {repo.latestCommit.message}
              </span>
            )}
          </>
        ) : (
          <p>
            {repo.commitState === 'empty'
              ? 'No commits found.'
              : 'Latest commit information is unavailable.'}
          </p>
        )}
      </div>
      <a
        className="button button--secondary github-repo-link"
        href={repo.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        View repository <ExternalLink size={15} />
      </a>
    </article>
  );
}

export function GitHubPanel({
  username,
  canEdit,
  onEdit,
}: {
  username?: string;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const [result, setResult] = useState<GitHubResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(username));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!username) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void loadPublicRepositories(username, {
      force: attempt > 0,
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setResult(null);
          setError(
            cause instanceof Error
              ? cause.message
              : 'Unable to load GitHub repositories.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [username, attempt]);

  if (!username)
    return (
      <Card className="github-panel">
        <EmptyState
          icon={<Github size={26} />}
          title="No GitHub account linked"
          description={
            canEdit
              ? 'Add an optional GitHub username to display your public repositories. You can also add projects manually.'
              : 'This student has not added a GitHub username.'
          }
          action={
            canEdit ? (
              <Button variant="secondary" onClick={onEdit}>
                Edit profile
              </Button>
            ) : undefined
          }
        />
      </Card>
    );

  return (
    <Card className="github-panel">
      <div className="profile-section-heading">
        <div>
          <h2>
            <Github size={19} /> Public repositories
          </h2>
          <p>Up to six recently pushed public repositories for @{username}.</p>
        </div>
        <div className="github-panel-actions">
          <a
            className="button button--secondary"
            href={`https://github.com/${encodeURIComponent(username)}?tab=repositories`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View GitHub <ExternalLink size={15} />
          </a>
          <Button
            variant="secondary"
            loading={loading}
            icon={<RefreshCw size={16} />}
            onClick={() => setAttempt((value) => value + 1)}
          >
            Refresh
          </Button>
        </div>
      </div>
      <p className="github-purpose">
        Repository activity represents the project as a whole.
      </p>
      {loading && !result && (
        <div className="github-loading" role="status">
          <p>Loading public repositories…</p>
          <div className="github-grid">
            {[0, 1].map((item) => (
              <div className="github-repository-card" key={item}>
                <LoadingSkeleton label="Loading repository" />
              </div>
            ))}
          </div>
        </div>
      )}
      {error && (
        <div className="github-error">
          <EmptyState
            icon={<Github size={24} />}
            title="GitHub repositories unavailable"
            description={error}
            action={
              <div className="github-error-actions">
                <Button
                  variant="secondary"
                  onClick={() => setAttempt((value) => value + 1)}
                >
                  Try again
                </Button>
                {canEdit && (
                  <Button variant="ghost" onClick={onEdit}>
                    Edit username
                  </Button>
                )}
              </div>
            }
          />
          <p>Manual projects remain available in your profile overview.</p>
        </div>
      )}
      {result && (
        <>
          <div className="github-result-info">
            <span>
              {result.source === 'live'
                ? 'Loaded from GitHub'
                : result.source === 'stale'
                  ? 'Last saved information'
                  : 'Recently cached information'}{' '}
              · {prettyDate(new Date(result.fetchedAt).toISOString())}
            </span>
            <span>
              {result.repositories.length}{' '}
              {result.repositories.length === 1 ? 'repository' : 'repositories'}
            </span>
          </div>
          {result.warning && (
            <p className="github-warning" role="status">
              {result.warning}
            </p>
          )}
          {result.repositories.length ? (
            <div className="github-grid">
              {result.repositories.map((repo) => (
                <RepositoryCard key={repo.id} repo={repo} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<GitBranch size={24} />}
              title="No public repositories yet"
              description="This GitHub account has no public repositories to display."
            />
          )}
        </>
      )}
    </Card>
  );
}
