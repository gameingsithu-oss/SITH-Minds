import React from 'react';

export const SithLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
    <path
      d="M52 46 L86 64 C97 70 97 96 76 96 L44 96 C25 96 24 73 36 66"
      stroke="currentColor"
      strokeWidth="14"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M68 74 L34 56 C23 50 23 24 44 24 L76 24 C95 24 96 47 84 54"
      stroke="#fad000"
      strokeWidth="14"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const GreatBulbIcon: React.FC<{ active?: boolean; size?: number; className?: string }> = ({
  active = false,
  size = 20,
  className = '',
}) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M32 6C20.4 6 11 15.2 11 26.6c0 7.4 3.9 13.8 9.8 17.5V48a4 4 0 0 0 4 4h14.4a4 4 0 0 0 4-4v-3.9C49.1 40.4 53 34 53 26.6 53 15.2 43.6 6 32 6Z"
      fill={active ? '#FAD000' : 'none'}
      stroke={active ? '#FAD000' : 'currentColor'}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path
      d="M24 56h16M27 61h10"
      stroke={active ? '#FAD000' : 'currentColor'}
      strokeWidth="4"
      strokeLinecap="round"
    />
    <path
      d="M28 24c0-2.5 1.8-4 4-4s4 1.5 4 4c0 3-8 4-8 8 0 2.5 1.8 4 4 4s4-1.5 4-4"
      stroke={active ? '#090b0f' : 'currentColor'}
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);
