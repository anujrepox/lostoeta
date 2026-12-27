import { useId } from 'react';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'h-7 w-7' }: BrandLogoProps) {
  const maskId = useId();

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <mask id={maskId}>
          <rect width="28" height="28" rx="7" fill="white" />
          <line
            x1="8.2"
            y1="7.5"
            x2="8.2"
            y2="20.5"
            stroke="black"
            strokeWidth="2.9"
            strokeLinecap="round"
          />
          <circle cx="16.4" cy="15.8" r="4.6" stroke="black" strokeWidth="2.8" />
        </mask>
      </defs>
      <rect width="28" height="28" rx="7" fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  );
}
