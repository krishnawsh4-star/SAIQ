import React from 'react';

export const EditorialCard = ({
  children,
  className = '',
  kicker,
  title,
  subtitle,
  action,
  headerBorder = true,
  variant = 'surface', // 'surface' (#FFFFFF) or 'neutral' (#EEF0EA)
}) => {
  const bgClass = variant === 'neutral' ? 'bg-[#EEF0EA]' : 'bg-[#FFFFFF]';

  return (
    <div
      className={`border border-[#DDE1D8] rounded-md ${bgClass} shadow-[0_1px_3px_rgba(37,42,38,0.04)] overflow-hidden transition-all duration-200 ${className}`}
    >
      {(title || kicker || action) && (
        <div
          className={`px-5 py-4 flex items-start justify-between ${
            headerBorder ? 'border-b border-[#DDE1D8]' : ''
          }`}
        >
          <div>
            {kicker && <p className="editorial-kicker mb-1">{kicker}</p>}
            {title && <h3 className="font-serif text-lg text-[#252A26] font-normal">{title}</h3>}
            {subtitle && <p className="text-xs text-[#747B73] mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="ml-4 flex-shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
};

export default EditorialCard;
