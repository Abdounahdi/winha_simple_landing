import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

export function Pawn({ color, ...props }: P & { color: string }) {
  return (
    <svg viewBox="0 0 48 64" aria-hidden="true" {...props}>
      <ellipse cx="24" cy="58" rx="20" ry="5" fill="rgb(4 26 92 / .25)" />
      <path d="M8 56c0-12 6-20 11-24a12 12 0 1 1 10 0c5 4 11 12 11 24z" fill={color} stroke="#0a1748" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="19" cy="18" rx="3.5" ry="5" fill="#fff" opacity=".55" />
    </svg>
  );
}

export function Crown(props: P) {
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true" {...props}>
      <path d="M6 38 2 10l16 12L32 2l14 20 16-12-4 28z" fill="#ffc61a" stroke="#0a1748" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="32" cy="27" r="4" fill="#d9252f" />
    </svg>
  );
}

export function Gift(props: P) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...props}>
      <path d="M22 14c-6-8-16-2-10 4 3 3 12 2 20 2-2-2-6-3-10-6zm20 0c6-8 16-2 10 4-3 3-12 2-20 2 2-2 6-3 10-6z" fill="#8a3fc6" stroke="#0a1748" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="8" y="20" width="48" height="12" rx="3" fill="#d9252f" stroke="#0a1748" strokeWidth="2.5" />
      <rect x="12" y="32" width="40" height="26" rx="3" fill="#d9252f" stroke="#0a1748" strokeWidth="2.5" />
      <path d="M32 20v38" stroke="#8a3fc6" strokeWidth="6" />
      <circle cx="44" cy="45" r="9" fill="#111" stroke="#ffc61a" strokeWidth="2" />
      <circle cx="41" cy="44" r="1.8" fill="#fff" />
      <circle cx="47" cy="44" r="1.8" fill="#fff" />
      <path d="M41 49h6" stroke="#fff" strokeWidth="1.6" />
    </svg>
  );
}
