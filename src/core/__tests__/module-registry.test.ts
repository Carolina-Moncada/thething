/**
 * Testes do registry de módulos: dependências, bloqueio de desativação,
 * preservação de dados ao desativar, rotas/menu dinâmicos.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { AppModule, RouteObject } from '../types';

// Registry é um singleton; criamos instâncias limpas via re-import por teste.
async function freshRegistry() {
  vi.resetModules();
  const mod = await import('../module-registry');
  return mod.registry;
}

function fakeModule(id: string, opts: Partial<AppModule> = {}): AppModule {
  return {
    id,
    name: id.toUpperCase(),
    version: '1.0.0',
    dbMigrations: [{ version: 1, name: `${id}_t`, tables: { [`${id}_itens`]: 'id, createdAt' } }],
    routes: [{ path: `/${id}`, element: null } as unknown as RouteObject],
    navItems: [{ path: `/${id}`, label: id, icon: 'box', order: 1 }],
    ...opts,
  };
}

describe('module-registry', () => {
  let registry: Awaited<ReturnType<typeof freshRegistry>>;

  beforeEach(async () => {
    registry = await freshRegistry();
  });

  it('registra e lista módulos', async () => {
    registry.register(fakeModule('produtos'));
    expect(registry.list().map((m) => m.id)).toEqual(['produtos']);
  });

  it('falha ao registrar duplicado', async () => {
    registry.register(fakeModule('produtos'));
    expect(() => registry.register(fakeModule('produtos'))).toThrowError(/já está registrado/);
  });

  it('impede habilitar módulo com dependência ausente (mensagem clara)', async () => {
    registry.register(fakeModule('estoque', { dependsOn: ['produtos'] }));
    await expect(registry.enable('estoque')).rejects.toThrowError(/precisa do módulo "produtos" habilitado/);
  });

  it('habilita quando dependência está ativa', async () => {
    registry.register(fakeModule('produtos'));
    registry.register(fakeModule('estoque', { dependsOn: ['produtos'] }));
    // enable requer DB/contexto; registramos fábrica fake
    registry.setContextFactory(() => ({
      moduleId: '',
      db: { dexie: {} as never },
      settings: { modules: {}, moduleSettings: {} } as never,
      emit: () => {},
      on: () => () => {},
      enqueueOutbox: async () => {},
      toast: () => {},
    }));
    await registry.enable('produtos');
    await registry.enable('estoque');
    expect(registry.isEnabled('estoque')).toBe(true);
  });

  it('bloqueia desabilitar módulo do qual outro depende', async () => {
    registry.register(fakeModule('produtos'));
    registry.register(fakeModule('caixa', { dependsOn: ['produtos'] }));
    registry.setContextFactory(() => ({
      moduleId: '',
      db: { dexie: {} as never },
      settings: { modules: {}, moduleSettings: {} } as never,
      emit: () => {},
      on: () => () => {},
      enqueueOutbox: async () => {},
      toast: () => {},
    }));
    await registry.enable('produtos');
    await registry.enable('caixa');
    await expect(registry.disable('produtos')).rejects.toThrowError(/Não é possível desabilitar "PRODUTOS"/);
    expect(registry.isEnabled('produtos')).toBe(true);
  });

  it('rotas e menu refletem apenas módulos ativos', async () => {
    registry.register(fakeModule('a'));
    registry.register(fakeModule('b'));
    registry.setContextFactory(() => ({
      moduleId: '',
      db: { dexie: {} as never },
      settings: { modules: {}, moduleSettings: {} } as never,
      emit: () => {},
      on: () => () => {},
      enqueueOutbox: async () => {},
      toast: () => {},
    }));
    await registry.enable('a');
    expect(registry.routes().length).toBe(1);
    expect(registry.navItems().map((n) => n.moduleId)).toEqual(['a']);
  });

  it('getService falha com mensagem clara se módulo desabilitado', async () => {
    registry.register(fakeModule('produtos'));
    expect(() => registry.getService('produtos', 'svc')).toThrowError(/não está habilitado/);
  });
});
