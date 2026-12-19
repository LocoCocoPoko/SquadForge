import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { Student } from '../../types/recruitment';

export function ProfileLink({
  student,
  children,
  className = '',
}: {
  student: Student;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      className={`student-profile-link ${className}`}
      to={`/profile/${student.id}`}
      aria-label={`View ${student.name}'s profile`}
    >
      {children ?? student.name}
    </Link>
  );
}
