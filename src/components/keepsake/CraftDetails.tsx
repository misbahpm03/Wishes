import React from "react";
import { cn } from "../../lib/utils";

interface BrassPaperclipProps {
  className?: string;
}

export const BrassPaperclip: React.FC<BrassPaperclipProps> = ({ className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 36 86"
    fill="none"
    className={cn("pointer-events-none select-none drop-shadow-[0_3px_4px_rgba(35,26,18,0.28)]", className)}
  >
    <path
      d="M11 66V20C11 11.7157 17.7157 5 26 5V5C29.866 5 33 8.13401 33 12V64C33 73.3888 25.3888 81 16 81V81C9.92487 81 5 76.0751 5 70V24C5 19.5817 8.58172 16 13 16V16C17.4183 16 21 19.5817 21 24V62"
      stroke="url(#brassGrad)"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <defs>
      <linearGradient id="brassGrad" x1="5" y1="5" x2="33" y2="81" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#D6BC85" />
        <stop offset="35%" stopColor="#9B7A43" />
        <stop offset="70%" stopColor="#CBB078" />
        <stop offset="100%" stopColor="#6D532B" />
      </linearGradient>
    </defs>
  </svg>
);
