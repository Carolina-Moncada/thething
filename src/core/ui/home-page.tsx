/**
 * Home (dashboard): widgets dos módulos ativos + atalhos.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { registry } from '../module-registry';
import { useSettingsStore } from '../settings/settings-store';
import { Card, PageHeader, EmptyState } from './components';
import { Icon } from './icons';

export function HomePage(): JSX.Element {
  const settings = useSettingsStore((s) => s.settings);
  const [, setTick] = useState(0);
  useEffect(() => {
    const on = () => setTick((x) => x + 1);
    window.addEventListener('modules-changed', on);
    return () => window.removeEventListener('modules-changed', on);
  }, []);

  const widgets = registry.dashboardWidgets();
  const nav = registry.navItems();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={`Bem-vindo, ${settings.nome}`} subtitle="Visão geral do seu negócio" />

      {widgets.length > 0 ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          {widgets.map((w) => (
            <Card key={w.id} title={w.title}>
              <w.component />
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          message="Nenhum módulo com painel ativo. Habilite módulos em Configurações › Módulos."
          icon="layers"
        />
      )}

      {nav.length > 0 && (
        <Card title="Atalhos">
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {nav.map((n) => (
              <li key={`${n.moduleId}:${n.path}`}>
                <Link
                  to={n.path}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <Icon name={n.icon} className="h-5 w-5 text-brand-700 dark:text-brand-300" />
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
