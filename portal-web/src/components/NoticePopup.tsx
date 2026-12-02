import { CheckCircle2 } from 'lucide-react';
import { useEffect } from 'react';

interface NoticePopupProps {
  message: string | null;
  onClose: () => void;
  durationMs?: number;
}

export function NoticePopup({
  message,
  onClose,
  durationMs = 1500,
}: NoticePopupProps) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(timer);
  }, [message, onClose, durationMs]);

  if (!message) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-5 z-50 flex justify-center px-4">
      <div
        className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-zinc-200 bg-white px-5 py-3.5 shadow-lg"
        onClick={onClose}
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
        </div>
        <p className="text-sm font-medium text-zinc-900">{message}</p>
      </div>
    </div>
  );
}
