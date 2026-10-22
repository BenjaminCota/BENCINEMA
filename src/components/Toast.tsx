import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: (id: string) => void }> = ({
  toast,
  onDismiss,
}) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-[#86efac] shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-[#fca5a5] shrink-0" />,
    info: <Info className="w-5 h-5 text-[#93c5fd] shrink-0" />,
  };

  const borders = {
    success: 'border-[#22c55e]/40 bg-[#142319]/95 text-[#f0fdf4]',
    error: 'border-[#ef4444]/40 bg-[#2b1214]/95 text-[#fef2f2]',
    info: 'border-[#3b82f6]/40 bg-[#111c2e]/95 text-[#eff6ff]',
  };

  return (
    <div
      className={`pointer-events-auto p-4 rounded-lg border shadow-xl backdrop-blur-md flex items-start gap-3 transition-all animate-in slide-in-from-bottom-3 ${
        borders[toast.type]
      }`}
    >
      {icons[toast.type]}
      <div className="flex-1 text-xs">
        <h4 className="font-semibold mb-0.5">{toast.title}</h4>
        <p className="opacity-90 leading-tight">{toast.message}</p>
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="opacity-70 hover:opacity-100 p-0.5"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
