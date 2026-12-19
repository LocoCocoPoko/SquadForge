import { Link } from 'react-router-dom';

export function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      className="brand"
      to="/"
      onClick={onClick}
      aria-label="SquadForge home"
    >
      <span className="brand-mark" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
          <path
            d="M13 2.8 22.1 8v10L13 23.2 3.9 18V8L13 2.8Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="m3.9 8 9.1 5.2L22.1 8M13 13.2v10M8.4 5.4l9.1 5.2v5.1l-4.5 2.6"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span>
        Squad<span className="brand-accent">Forge</span>
        <small>RSET COMMUNITY</small>
      </span>
    </Link>
  );
}
