/**
 * Bootstrap do app: carrega config, abre o banco com migrações agregadas,
 * registra módulos e aplica flags habilitadas.
 */
import { registry } from './module-registry';
import { initDb, getDb, applyMigrations, enqueueOutbox } from './db';
import { eventBus } from './event-bus';
import { useSettingsStore } from './settings/settings-store';
import { toast } from './ui/toast-store';
import { appConfig } from '../app.config';
import type { ModuleContext } from './types';
import { getDeviceId } from './utils/id';

let _booted = false;

export function makeModuleContext(moduleId: string): ModuleContext {
  return {
    moduleId,
    db: { dexie: getDb() },
    settings: useSettingsStore.getState().settings,
    emit: (event, payload) => eventBus.emit(event, payload, moduleId),
    on: (event, handler) => eventBus.on(event, handler, moduleId),
    enqueueOutbox,
    toast,
  };
}

export async function bootApp(): Promise<void> {
  if (_booted) return;
  _booted = true;

  // 1. Banco base (core) + configurações
  const db = initDb();
  await useSettingsStore.load();

  // 2. Registra módulos candidatos ANTES de abrir o schema definitivo,
  //    para que as migrações de todos sejam aplicadas na abertura inicial.
  for (const manifest of appConfig.modules) {
    try {
      registry.register(manifest);
    } catch (err) {
      console.error('[boot] falha ao registrar módulo:', err);
      toast((err as Error).message, 'error');
    }
  }

  // 3. Aplica migrações agregadas (todas as tabelas conhecidas ficam no schema;
  //    dados de módulos desativados permanecem preservados).
  await applyMigrations(db, registry.aggregatedMigrations());

  // 4. Fábrica de contexto + flags habilitadas
  registry.setContextFactory(makeModuleContext);
  const settings = useSettingsStore.getState().settings;
  await registry.applyFlags(settings);

  // 5. Persistência solicitada (evita despejo dos dados pelo navegador)
  requestPersistentStorage();
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) {
      const already = await navigator.storage.persisted?.();
      if (already) return true;
      const granted = await navigator.storage.persist();
      if (!granted) {
        toast(
          'O navegador recusou armazenamento persistente. Seus dados continuam salvos, mas podem ser removidos se o espaço estiver baixo.',
          'info'
        );
      }
      return granted;
    }
  } catch (err) {
    console.warn('[boot] storage.persist indisponível:', err);
  }
  return false;
}

export { getDeviceId };
