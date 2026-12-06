/**
 * App root: boot + rotas dinâmicas dos módulos ativos.
 */
import { useEffect, useState } from 'react';
import { createBrowserRouter, RouterProvider, useNavigate } from 'react-router-dom';
import { bootApp } from './core/bootstrap';
import { registry } from './core/module-registry';
import { Shell } from './core/ui/shell';
import { HomePage } from './core/ui/home-page';
import { ToastHost } from './core/ui/toast-host';
import { SettingsPage } from './core/settings/SettingsPage';

function NotFound(): JSX.Element {
  const navigate = useNavigate();
  return (
    <div className="py-16 text-center">
      <h1 className="text-lg font-bold">Página não encontrada</h1>
      <p className="mt-2 text-sm text-slate-500">O endereço acessado não existe ou pertence a um módulo desativado.</p>
      <button onClick={() => navigate('/')} className="mt-4 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white">
        Voltar ao início
      </button>
    </div>
  );
}

export default function App(): JSX.Element {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routerKey, setRouterKey] = useState(0);

  useEffect(() => {
    bootApp()
      .then(() => setReady(true))
      .catch((err) => {
        console.error(err);
        setError((err as Error).message || 'Falha ao iniciar o aplicativo.');
      });
  }, []);

  // Reconstrói o router quando módulos são habilitados/desabilitados
  useEffect(() => {
    const on = () => setRouterKey((k) => k + 1);
    window.addEventListener('modules-changed', on);
    return () => window.removeEventListener('modules-changed', on);
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-md p-8 text-center" role="alert">
        <h1 className="text-lg font-bold text-red-600">Não foi possível abrir o app</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{error}</p>
        <p className="mt-2 text-xs text-slate-500">
          Dica: evite modo de navegação privada; ele pode bloquear o armazenamento local.
        </p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Carregando">
        <span className="animate-pulse text-sm text-slate-500">Abrindo seus dados locais…</span>
      </div>
    );
  }

  const router = createBrowserRouter([
    {
      path: '/',
      element: <Shell />,
      children: [
        { index: true, element: <HomePage /> },
        { path: 'configuracoes', element: <SettingsPage /> },
        ...registry.routes(),
        { path: '*', element: <NotFound /> },
      ],
    },
  ]);

  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Pular para o conteúdo
      </a>
      <RouterProvider key={routerKey} router={router} />
      <ToastHost />
    </>
  );
}
