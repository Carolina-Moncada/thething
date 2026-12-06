/**
 * Toast host — renderiza a fila global de notificações.
 */
import { useToastStore } from './toast-store';
import { Icon } from './icons';

export function ToastHost(): JSX.Element {
  const toasts = useToastStore((s) => s.toasts);
  const remove = useToastStore((s) => s.remove);
  if (toasts.length === 0) return <></>;
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-4">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => remove(t.id)}
          className={`pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-xl px-4 py-3 text-left text-sm font-medium shadow-lg ${
            t.kind === 'error'
              ? 'bg-red-600 text-white'
              : t.kind === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-white dark:bg-slate-700'
          }`}
        >
          <Icon name={t.kind === 'error' ? 'alert' : t.kind === 'success' ? 'check' : 'alert'} className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.message}</span>
        </button>
      ))}
    </div>
  );
}
