// ============================================================
// LOGEK — Bottom Navigation Bar
// ============================================================

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

export type NavTab = 'learn' | 'progress' | 'review' | 'profile';

interface BottomNavProps {
  active: NavTab;
  onChange: (tab: NavTab) => void;
  reviewCount?: number;
  className?: string;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: (active: boolean) => React.ReactElement }[] = [
  {
    id: 'learn',
    label: 'Learn',
    icon: (active) => (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
      </svg>
    ),
  },
  {
    id: 'progress',
    label: 'Progress',
    icon: (active) => (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
      </svg>
    ),
  },
  {
    id: 'review',
    label: 'Review',
    icon: (active) => (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
      </svg>
    ),
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: (active) => (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? 0 : 1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
      </svg>
    ),
  },
];

export function BottomNav({ active, onChange, reviewCount = 0, className }: BottomNavProps) {
  return (
    <nav
      className={cn(
        'glass border-t border-line-soft flex-shrink-0',
        'lg:border-t-0 lg:border-r lg:w-20 lg:h-full',
        className
      )}
    >
      <div className="flex items-stretch h-16 pb-safe lg:flex-col lg:h-full lg:pb-0 lg:pt-8 lg:gap-3 lg:items-center">
        {NAV_ITEMS.map(item => {
          const isActive = item.id === active;
          const hasCount = item.id === 'review' && reviewCount > 0;

          return (
            <button
              key={item.id}
              onClick={() => onChange(item.id)}
              className={cn(
                'flex-1 flex flex-col items-center justify-center gap-0.5 relative',
                'lg:flex-none lg:w-14 lg:h-14 lg:rounded-2xl',
                'transition-colors duration-200',
                isActive ? 'text-accent lg:bg-accent/10' : 'text-faint hover:text-muted lg:hover:bg-line-soft'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute top-0 inset-x-1/4 h-0.5 bg-accent rounded-full lg:hidden"
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                />
              )}
              <div className="relative">
                {item.icon(isActive)}
                {hasCount && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-error rounded-full text-white text-2xs flex items-center justify-center font-bold">
                    {reviewCount > 9 ? '9+' : reviewCount}
                  </span>
                )}
              </div>
              <span className={cn('text-2xs font-medium tracking-wide lg:hidden', isActive ? 'text-accent' : 'text-faint')}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
