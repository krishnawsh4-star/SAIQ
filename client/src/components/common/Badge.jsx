import React from 'react';

const BADGE_STYLES = {
  safe: 'bg-[#EEF3EE] text-[#496653] border-[#C6D8C9]',
  exemplary: 'bg-[#E7EFE8] text-[#344E3D] border-[#B2CCA7]',
  warning: 'bg-[#F9F5EC] text-[#9E6E2E] border-[#EBDCB9]',
  critical: 'bg-[#F8ECEB] text-[#A43E32] border-[#E8C5C1]',
  info: 'bg-[#EEF3F6] text-[#3B596A] border-[#CADAE4]',
  neutral: 'bg-[#EEF0EA] text-[#747B73] border-[#DDE1D8]',
};

export const Badge = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = '',
  dot = false,
}) => {
  const style = BADGE_STYLES[variant] || BADGE_STYLES.neutral;
  const sizeClass =
    size === 'sm'
      ? 'text-[10px] px-1.5 py-0.5 tracking-wider'
      : 'text-xs px-2.5 py-1 tracking-wide';

  return (
    <span
      className={`inline-flex items-center font-medium border rounded uppercase ${sizeClass} ${style} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
            variant === 'critical'
              ? 'bg-[#A43E32]'
              : variant === 'warning'
              ? 'bg-[#9E6E2E]'
              : variant === 'safe' || variant === 'exemplary'
              ? 'bg-[#496653]'
              : 'bg-[#747B73]'
          }`}
        />
      )}
      {children}
    </span>
  );
};

export default Badge;
