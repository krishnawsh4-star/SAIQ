import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export const Modal = ({
  isOpen,
  onClose,
  title,
  kicker,
  children,
  maxWidth = 'max-w-lg',
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1F2420]/60 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div
          className={`relative w-full ${maxWidth} bg-[#FFFFFF] border border-[#DDE1D8] rounded-md shadow-xl p-6 overflow-hidden z-10 transition-all`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between border-b border-[#DDE1D8] pb-4 mb-5">
            <div>
              {kicker && <p className="editorial-kicker mb-1">{kicker}</p>}
              {title && <h3 className="font-serif text-xl text-[#252A26] font-normal">{title}</h3>}
            </div>
            <button
              onClick={onClose}
              className="text-[#747B73] hover:text-[#252A26] p-1 rounded hover:bg-[#EEF0EA] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>{children}</div>
        </div>
      </div>
    </div>
  );
};

export default Modal;
