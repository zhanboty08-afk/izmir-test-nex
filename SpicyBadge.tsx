import { memo } from 'react';

/**
 * Компактная векторная иконка стручкового перца чили
 */
export function ChiliIcon({ size = 12, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Черенок перца */}
      <path
        d="M11.2 2.1c.9-.5 2-.3 2.6.5"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      {/* Стручок перца чили */}
      <path
        d="M10.8 3.3c1.3.4 2.1 1.7 1.8 3.1-.7 3.5-3.8 6.4-7.6 7.3-.9.2-1.8-.1-2.2-.8-.3-.5-.1-1.2.5-1.4 2.7-.9 4.7-2.8 5.4-5.4.3-1.2 1-2.5 2.1-2.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Красный бейдж остроты с маленькой иконкой перца чили
 */
export const SpicyBadge = memo(function SpicyBadge({
  label,
  size = 'sm',
}: {
  label: string;
  size?: 'sm' | 'md';
}) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full border border-spicy-border bg-spicy-bg font-semibold text-spicy select-none',
        size === 'md' ? 'px-2.5 py-1 text-[11.5px] leading-none' : 'h-[26px] px-2.5 text-[11px] leading-none',
      ].join(' ')}
    >
      <ChiliIcon size={size === 'md' ? 13 : 12} className="shrink-0" />
      <span>{label}</span>
    </span>
  );
});
