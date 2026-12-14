import { useEffect, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastState {
  type: ToastType;
  message: string;
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

const icons: Record<ToastType, ReactNode> = {
  success: <CheckCircle2 size={18} className="text-emerald-500" />,
  error: <AlertCircle size={18} className="text-red-500" />,
  info: <Info size={18} className="text-sky-500" />,
};

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  function showToast(type: ToastType, message: string) {
    setToast({ type, message });
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  return { toast, showToast, dismiss: () => setToast(null) };
}

export function ToastContainer({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;
  return (
    <div className="fixed top-5 right-5 z-[60] animate-[toastIn_0.25s_ease-out]">
      <div className="flex items-start gap-3 bg-white border border-gray-100 shadow-lg rounded-xl px-4 py-3 max-w-sm">
        {icons[toast.type]}
        <p className="text-sm text-navy-900 leading-relaxed flex-1">{toast.message}</p>
        <button onClick={onDismiss} className="text-gray-300 hover:text-gray-500" aria-label="Tutup notifikasi">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
