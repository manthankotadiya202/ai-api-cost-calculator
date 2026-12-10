/** The AI Cost Per Token coin mark. Same drawing as app/icon.svg. */
export function CoinMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <circle cx="32" cy="32" r="30" fill="#FFB020" />
      <circle cx="32" cy="32" r="30" fill="none" stroke="#D98200" strokeWidth="3" />
      <circle cx="32" cy="32" r="23" fill="#FFC94D" stroke="#F29A00" strokeWidth="2" />
      <path d="M32 11Q34.6 29.4 53 32Q34.6 34.6 32 53Q29.4 34.6 11 32Q29.4 29.4 32 11Z" fill="#1B1F4B" />
    </svg>
  );
}
