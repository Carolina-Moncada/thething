/**
 * Shell da aplicação: cabeçalho, navegação inferior (mobile) / lateral (desktop),
 * indicador online/offline, botão de instalação PWA e aviso de atualização.
 * Rotas e menu são gerados dinamicamente a partir dos módulos ativos.
 */
import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { registry } from '../module-registry';
import { useSettingsStore } from '../settings/settings-store';
import { Icon } from './icons';
import { t } from '../i18n';

// ---- Indicador online/offline --------------------------------------------------

export function OnlineIndicator(): JSX.Element {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  return (
    <span
      role="status"
      aria-label={online ? t('status.online') : t('status.offline')}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
        online
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
          : 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100'
      }`}
    >
      {online ? <Icon name="check" className="h-3.5 w-3.5" /> : <Icon name="wifi_off" className="h-3.5 w-3.5" />}
      {online ? 'Online' : 'Offline'}
    </span>
  );
}

// ---- Instalação PWA + atualização -----------------------------------------------

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

export function usePwa(): { canInstall: boolean; install: () => Promise<void>; needsReload: boolean; reload: () => void } {
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [needsReload, setNeedsReload] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    // vite-plugin-pwa virtual module (registrado em main.tsx) nos avisa via evento custom
    const onUpdate = () => setNeedsReload(true);
    window.addEventListener('pwa-update-found', onUpdate);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('pwa-update-found', onUpdate);
    };
  }, []);

  const install = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    setInstallEvt(null);
  };

  const reload = () => {
    // dispara o skipWaiting no SW registrado em main.tsx
    window.dispatchEvent(new CustomEvent('pwa-skip-waiting'));
    setTimeout(() => window.location.reload(), 300);
  };

  return { canInstall: !!installEvt, install, needsReload, reload };
}

export function PwaControls(): JSX.Element | null {
  const { canInstall, install, needsReload, reload } = usePwa();
  if (!canInstall && !needsReload) return null;
  return (
    <div className="flex items-center gap-2">
      {needsReload && (
        <button
          onClick={reload}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
        >
          <Icon name="refresh" className="h-4 w-4" />
          {t('pwa.atualizacao')}
        </button>
      )}
      {canInstall && (
        <button
          onClick={install}
          className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
        >
          <Icon name="download" className="h-4 w-4" />
          {t('pwa.instalar')}
        </button>
      )}
    </div>
  );
}

// ---- Navegação dinâmica ------------------------------------------------------------

function NavLinks({ compact = false }: { compact?: boolean }): JSX.Element {
  const items = registry.navItems();
  const cls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
    } ${compact ? 'flex-col gap-0.5 px-2 py-1.5 text-[11px]' : ''}`;

  const home = (
    <NavLink key="__home" to="/" end className={cls}>
      <Icon name="home" className={compact ? 'h-5 w-5' : 'h-5 w-5'} />
      {t('nav.inicio')}
    </NavLink>
  );

  const mods = items.map((n) => (
    <NavLink key={`${n.moduleId}:${n.path}`} to={n.path} className={cls}>
      <Icon name={n.icon} className="h-5 w-5" />
      {n.label}
    </NavLink>
  ));

  const settings = (
    <NavLink key="__cfg" to="/configuracoes" className={cls}>
      <Icon name="settings" className="h-5 w-5" />
      {t('nav.configuracoes')}
    </NavLink>
  );

  return (
    <nav aria-label="Navegação principal" className={compact ? 'flex flex-row justify-around' : 'flex flex-col gap-1'}>
      {[home, ...mods, settings]}
    </nav>
  );
}

// ---- Shell ---------------------------------------------------------------------------

export function Shell(): JSX.Element {
  const settings = useSettingsStore((s) => s.settings);
  const [, setTick] = useState(0);

  // Re-renderiza quando módulos mudam (habilitar/desabilitar)
  useEffect(() => {
    const on = () => setTick((x) => x + 1);
    window.addEventListener('modules-changed', on);
    return () => window.removeEventListener('modules-changed', on);
  }, []);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Sidebar desktop */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 md:block">
        <div className="mb-4 flex items-center gap-2 px-2 pt-1">
          {settings.logoDataUrl ? (
            <img src={settings.logoDataUrl} alt="" className="h-8 w-8 rounded object-contain" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white">
              <Icon name="store" className="h-5 w-5" />
            </span>
          )}
          <span className="truncate text-sm font-bold">{settings.nome}</span>
        </div>
        <NavLinks />
      </aside>

      {/* Cabeçalho mobile */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-white">
            <Icon name="store" className="h-5 w-5" />
          </span>
          <span className="truncate text-sm font-bold">{settings.nome}</span>
        </div>
        <div className="flex items-center gap-2">
          <PwaControls />
          <OnlineIndicator />
        </div>
      </header>

      {/* Cabeçalho desktop (indicadores) */}
      <div className="hidden items-center justify-end gap-2 border-b border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-900 md:flex">
        <PwaControls />
        <OnlineIndicator />
      </div>

      <main className="flex-1 px-4 pb-24 pt-4 md:pb-8" id="conteudo">
        <Outlet />
      </main>

      {/* Barra inferior mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-800 dark:bg-slate-900 md:hidden">
        <NavLinks compact />
      </nav>
    </div>
  );
}
