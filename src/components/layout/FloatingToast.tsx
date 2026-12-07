import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function FloatingToast({ children, secondary = false, color = 'bg-[#FFF3B0]' }: {
  children: ReactNode; secondary?: boolean; color?: string;
}) {
  return createPortal(
    <div role="status" className={`pointer-events-none fixed inset-x-0 z-[10000] flex justify-center px-3 ${secondary ? 'bottom-20' : 'top-[max(12px,env(safe-area-inset-top))]'}`}>
      <div className={`floating-notice cartoon-card-sm max-w-sm px-3.5 py-2 text-center text-xs font-extrabold text-[#2B2338] shadow-lg ${color}`}>{children}</div>
    </div>, document.body,
  );
}

export function useFloatingToast(color?: string) {
  const [notice, setNotice] = useState<{ text: string; count: number } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 1800);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const show = (text: string) => setNotice(old => ({ text, count: (old?.count ?? 0) + 1 }));
  return { show, toast: notice && <FloatingToast key={notice.count} color={color}>{notice.text}</FloatingToast> };
}
