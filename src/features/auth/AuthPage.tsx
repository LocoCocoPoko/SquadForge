import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { Brand } from '../../components/layout/Brand';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Display';
import { Input } from '../../components/ui/Fields';
import { supabase } from '../../data/supabase/client';
import { useWorkspaceAuth } from '../../data/supabase/WorkspaceAuth';
import {
  clearOpportunitySignup,
  opportunityReturnPath,
  readOpportunitySignup,
  rememberOpportunitySignup,
} from '../opportunities/opportunityNavigation';
import './auth.css';

export function AuthPage() {
  const { session, loading, configured, authError, selectMode, signOut } =
    useWorkspaceAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [register, setRegister] = useState(
    location.search.includes('register'),
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const parameters = [
      new URLSearchParams(location.search),
      new URLSearchParams(location.hash.slice(1)),
    ];
    if (
      parameters.some((params) => params.has('error') || params.has('error_code'))
    )
      setError(
        'The email verification link is invalid or has expired. Register again to request a new verification email.',
      );
  }, [location.search, location.hash]);
  const requestedDestination =
    typeof location.state?.from === 'string' &&
    location.state.from.startsWith('/') &&
    !location.state.from.startsWith('//')
      ? location.state.from
      : opportunityReturnPath(new URLSearchParams(location.search).get('returnTo'));
  const destination = requestedDestination ??
    (session ? readOpportunitySignup(session.user.id) : undefined) ?? '/profile';

  useEffect(() => {
    if (session?.user.email_confirmed_at) {
      selectMode('live');
      clearOpportunitySignup(session.user.id);
      navigate(destination, { replace: true });
    }
  }, [session?.user.email_confirmed_at, destination, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (register) {
        const { data, error: failure } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (failure) throw new Error(failure.message);
        if (!data.session?.user.email_confirmed_at) {
          if (data.user && requestedDestination)
            rememberOpportunitySignup(data.user.id, requestedDestination);
          setMessage(
            'Check your email for the verification link. Once your email is confirmed, sign in to continue.',
          );
          setPassword('');
        }
      } else {
        const { data, error: failure } = await supabase.auth.signInWithPassword(
          { email: email.trim(), password },
        );
        if (failure) throw new Error(failure.message);
        if (!data.user.email_confirmed_at) {
          await signOut();
          throw new Error('Verify your email before entering the workspace.');
        }
      }
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to authenticate. Try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  function demo() {
    selectMode('demo');
    navigate('/open-slots');
  }
  return (
    <div className="auth-page">
      <header className="auth-header">
        <Brand />
        <Link to="/" className="auth-home-link">
          Back to home
        </Link>
      </header>
      <main className="auth-layout">
        <section className="auth-intro">
          <div className="auth-intro-mark">
            <ShieldCheck size={34} />
          </div>
          <p className="auth-eyebrow">RSET STUDENT WORKSPACE</p>
          <h1>
            Find your people.
            <br />
            Build together<span>.</span>
          </h1>
          <p>
            Sign in with a verified email to discover open roles, share ideas
            and collaborate with other students.
          </p>
          <div className="auth-intro-feature">
            <LockKeyhole size={18} /> Your email stays private.
          </div>
          <div className="auth-intro-feature">
            <CheckCircle2 size={18} /> Your real workspace is shared securely.
          </div>
        </section>
        <Card className="auth-card">
          <div className="auth-icon">
            <Mail size={24} />
          </div>
          <h2>{register ? 'Create your account' : 'Welcome back'}</h2>
          <p>
            {register
              ? 'Verify your email to create a student account.'
              : 'Sign in to your authenticated SquadForge workspace.'}
          </p>
          {!configured ? (
            <>
              <p role="alert" className="auth-error">
                The Supabase connection is unavailable. You can continue
                exploring the demo.
              </p>
              <Button onClick={demo}>Open demo workspace</Button>
            </>
          ) : (
            <>
              <form className="auth-form" onSubmit={submit}>
                <Input
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
                <Input
                  label="Password"
                  type="password"
                  required
                  minLength={register ? 8 : 1}
                  autoComplete={register ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  hint={register ? 'Use at least 8 characters.' : undefined}
                />
                {(error || authError) && (
                  <p role="alert" className="auth-error">
                    {error || authError}
                  </p>
                )}
                {message && (
                  <p role="status" className="auth-success">
                    <CheckCircle2 size={18} />
                    {message}
                  </p>
                )}
                <Button
                  type="submit"
                  loading={busy || loading}
                  icon={<ArrowRight size={17} />}
                >
                  {register ? 'Create account' : 'Sign in'}
                </Button>
              </form>
              <div className="auth-switch">
                <span>
                  {register ? 'Already have an account?' : 'New to SquadForge?'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRegister(!register);
                    setError('');
                    setMessage('');
                    setPassword('');
                  }}
                >
                  {register ? 'Sign in' : 'Create an account'}
                </button>
              </div>
              <div className="auth-demo">
                <p>
                  Explore a fictional workspace with sample teams and student
                  profiles.
                </p>
                <Button variant="secondary" onClick={demo}>
                  Try demo workspace
                </Button>
              </div>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
