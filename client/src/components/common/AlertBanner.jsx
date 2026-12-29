import React from 'react';
import { AlertTriangle, CheckCircle2, Info, AlertOctagon, X } from 'lucide-react';

const ICONS = {
  critical: AlertOctagon,
  warning: AlertTriangle,
  safe: CheckCircle2,
  info: Info,
};

const STYLES = {
  critical: 'bg-[#F8ECEB] border-[#E8C5C1] text-[#A43E32]',
  warning: 'bg-[#F9F5EC] border-[#EBDCB9] text-[#9E6E2E]',
  safe: 'bg-[#EEF3EE] border-[#C6D8C9] text-[#496653]',
  info: 'bg-[#EEF3F6] border-[#CADAE4] text-[#3B596A]',
};

export const AlertBanner = ({
  variant = 'warning',
  title,
  message,
  action,
  onDismiss,
  className = '',
}) => {
  const Icon = ICONS[variant] || Info;
  const style = STYLES[variant] || STYLES.info;

  return (
    <div className={`border rounded-md p-4 flex items-start space-x-3.5 ${style} ${className}`}>
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5 opacity-90" />
      <div className="flex-1">
        {title && <h4 className="text-sm font-semibold tracking-tight">{title}</h4>}
        {message && <p className="text-xs mt-0.5 opacity-90 leading-relaxed">{message}</p>}
        {action && <div className="mt-2.5">{action}</div>}
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-current opacity-60 hover:opacity-100 p-0.5 transition-opacity"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default AlertBanner;
