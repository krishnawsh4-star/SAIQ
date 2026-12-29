import React from 'react';
import Badge from './Badge';

export const StatsCard = ({
  kicker,
  value,
  unit = '',
  label,
  sublabel,
  status = null,
  icon: Icon,
}) => {
  return (
    <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-5 shadow-[0_1px_3px_rgba(37,42,38,0.04)] relative overflow-hidden flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          {kicker && <span className="editorial-kicker">{kicker}</span>}
          {Icon && <Icon className="w-4 h-4 text-[#8B967A]" />}
        </div>
        <div className="flex items-baseline space-x-1.5">
          <span className="font-sans font-semibold text-3xl sm:text-4xl text-[#252A26] tracking-tight tabular-nums">
            {value}
          </span>
          {unit && <span className="font-sans text-sm text-[#747B73] font-medium">{unit}</span>}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-[#EEF0EA] flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-[#252A26]">{label}</p>
          {sublabel && <p className="text-[11px] text-[#747B73] mt-0.5">{sublabel}</p>}
        </div>
        {status && (
          <Badge variant={status.variant} size="sm" dot>
            {status.text}
          </Badge>
        )}
      </div>
    </div>
  );
};

export default StatsCard;
