'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

interface NavLinkProps {
  to: string;
  end?: boolean;
  className?: string | ((state: { isActive: boolean }) => string);
  children?: ReactNode | ((state: { isActive: boolean }) => ReactNode);
  onClick?: () => void;
  title?: string;
}

/**
 * Drop-in replacement for react-router's NavLink, backed by next/link.
 * Supports the render-prop API for both `className` and `children`.
 */
export default function NavLink({ to, end = false, className, children, onClick, title }: NavLinkProps) {
  const pathname = usePathname() ?? '';
  const isActive = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);

  const resolvedClassName = typeof className === 'function' ? className({ isActive }) : className;
  const resolvedChildren = typeof children === 'function' ? children({ isActive }) : children;

  return (
    <Link href={to} className={resolvedClassName} onClick={onClick} title={title}>
      {resolvedChildren}
    </Link>
  );
}
