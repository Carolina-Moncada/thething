/**
 * Module Registry — coração da arquitetura plugável.
 *
 * - Registra módulos candidatos (de `app.config.ts`).
 * - Valida dependências (`dependsOn`) com mensagens claras em português.
 * - Resolve rotas, itens de menu e widgets dinamicamente a partir dos
 *   módulos HABILITADOS nas configurações.
 * - Desabilitar módulo NÃO apaga dados: apenas oculta rotas/menu e
 *   cancela os listeners do event bus daquele módulo.
 * - Impede desabilitar um módulo do qual outros módulos ativos dependem.
 */
import type {
  AppModule,
  DbMigration,
  ModuleContext,
  NavItem,
  ResolvedNavItem,
  RouteObject,
  Widget,
} from './types';
import { eventBus } from './event-bus';
import { getDb, enqueueOutbox } from './db';
import { toast } from './ui/toast-store';
import type { BusinessSettings } from './types';

export class ModuleError extends Error {}

interface RegisteredModule {
  manifest: AppModule;
  enabled: boolean;
  installed: boolean;
  unsubscribes: Array<() => void>;
  services?: Record<string, unknown>;
}

class ModuleRegistry {
  private modules = new Map<string, RegisteredModule>();
  /** contador global de versões do schema (core ocupa a v1) */
  private currentSchemaVersion = 1;
  private ctxFactory: ((moduleId: string) => ModuleContext) | null = null;

  /** Fábrica de contexto injetada pelo bootstrap (evita ciclo core->settings). */
  setContextFactory(factory: (moduleId: string) => ModuleContext): void {
    this.ctxFactory = factory;
  }

  /** Registra o manifesto de um módulo candidato. */
  register(manifest: AppModule): void {
    if (!manifest.id) throw new ModuleError('Módulo sem id definido.');
    if (this.modules.has(manifest.id)) {
      throw new ModuleError(`Módulo "${manifest.id}" já está registrado.`);
    }
    // Aloca um bloco de versões de schema contíguo e determinístico por módulo.
    const start = this.currentSchemaVersion + 1;
    this.currentSchemaVersion += Math.max(manifest.dbMigrations.length, 1);
    this.modules.set(manifest.id, {
      manifest,
      enabled: false,
      installed: false,
      nextVersion: start,
      unsubscribes: [],
    });
  }

  get(id: string): AppModule | undefined {
    return this.modules.get(id)?.manifest;
  }

  list(): AppModule[] {
    return [...this.modules.values()].map((m) => m.manifest);
  }

  isEnabled(id: string): boolean {
    return this.modules.get(id)?.enabled === true;
  }

  enabledModules(): AppModule[] {
    return [...this.modules.values()]
      .filter((m) => m.enabled)
      .map((m) => m.manifest);
  }

  /** Aplica as flags de módulos vindas das configurações + instala/ativa. */
  async applyFlags(settings: BusinessSettings): Promise<void> {
    for (const [id, on] of Object.entries(settings.modules)) {
      const mod = this.modules.get(id);
      if (!mod) continue; // flag para módulo não instalado: ignora
      if (on && !mod.enabled) await this.enable(id);
      if (!on && mod.enabled) {
        // desabilitação silenciosa durante bootstrap só ocorre se dependências
        // ainda estiverem coerentes; caso contrário mantemos ativo e avisamos.
        try {
          await this.disable(id);
        } catch (err) {
          toast((err as Error).message, 'error');
        }
      }
    }
  }

  /** Valida dependências de um módulo contra o conjunto que ficará ativo. */
  private validateDependencies(mod: AppModule, activeIds: Set<string>): void {
    for (const dep of mod.dependsOn ?? []) {
      if (!this.modules.has(dep)) {
        throw new ModuleError(
          `O módulo "${mod.name}" depende do módulo "${dep}", que não está instalado no app.`
        );
      }
      if (!activeIds.has(dep)) {
        throw new ModuleError(
          `O módulo "${mod.name}" precisa do módulo "${dep}" habilitado. Habilite "${dep}" primeiro.`
        );
      }
    }
  }

  /** Módulos ativos que dependem de `id`. */
  dependentsOf(id: string): AppModule[] {
    return this.enabledModules().filter(
      (m) => m.id !== id && (m.dependsOn ?? []).includes(id)
    );
  }

  async enable(id: string): Promise<void> {
    const reg = this.modules.get(id);
    if (!reg) throw new ModuleError(`Módulo "${id}" não encontrado.`);
    if (reg.enabled) return;

    const activeIds = new Set(this.enabledModules().map((m) => m.id));
    activeIds.add(id);
    this.validateDependencies(reg.manifest, activeIds);

    // Instala migrações do banco na primeira ativação.
    if (!reg.installed) {
      const db = getDb();
      let v = reg.nextVersion;
      for (const m of reg.manifest.dbMigrations) {
        db.version(v).stores(m.tables);
        v++;
      }
      await db.open();
      if (reg.manifest.onInstall) {
        await reg.manifest.onInstall(this.makeCtx(id));
      }
      reg.installed = true;
    }

    // Escuta eventos declarados.
    if (reg.manifest.events) {
      for (const [ev, handler] of Object.entries(reg.manifest.events.listens)) {
        const unsub = eventBus.on(ev, handler, id);
        reg.unsubscribes.push(unsub);
      }
    }

    reg.enabled = true;
    if (reg.manifest.onEnable) {
      await reg.manifest.onEnable(this.makeCtx(id));
    }
  }

  async disable(id: string): Promise<void> {
    const reg = this.modules.get(id);
    if (!reg) throw new ModuleError(`Módulo "${id}" não encontrado.`);
    if (!reg.enabled) return;

    const dependents = this.dependentsOf(id);
    if (dependents.length > 0) {
      throw new ModuleError(
        `Não é possível desabilitar "${reg.manifest.name}": o(s) módulo(s) ` +
          `${dependents.map((d) => `"${d.name}"`).join(', ')} depende(m) dele. ` +
          `Desabilite primeiro ${dependents.length > 1 ? 'esses módulos' : 'esse módulo'}.`
      );
    }

    // Para de ouvir eventos e oculta rotas/menu. Dados NÃO são apagados.
    for (const unsub of reg.unsubscribes) unsub();
    reg.unsubscribes = [];
    eventBus.offModule(id);

    reg.enabled = false;
    if (reg.manifest.onDisable) {
      await reg.manifest.onDisable(this.makeCtx(id));
    }
  }

  /** Serviço exposto por um módulo ativo (regra: nunca importar outro módulo). */
  getService<T>(moduleId: string, serviceName: string): T {
    const reg = this.modules.get(moduleId);
    if (!reg || !reg.enabled) {
      throw new ModuleError(`Módulo "${moduleId}" não está habilitado.`);
    }
    const svc = reg.services?.[serviceName];
    if (!svc) {
      throw new ModuleError(`Serviço "${serviceName}" não encontrado no módulo "${moduleId}".`);
    }
    return svc as T;
  }

  /** Permite que o bootstrap/módulo publique serviços no registry. */
  exposeService(moduleId: string, serviceName: string, service: unknown): void {
    const reg = this.modules.get(moduleId);
    if (!reg) throw new ModuleError(`Módulo "${moduleId}" não registrado.`);
    reg.services ??= {};
    reg.services[serviceName] = service;
  }

  private makeCtx(moduleId: string): ModuleContext {
    if (this.ctxFactory) return this.ctxFactory(moduleId);
    throw new ModuleError('Contexto de módulo indisponível: registre a fábrica de contexto.');
  }

  // ---- Resoluções dinâmicas para o shell ----------------------------------

  routes(): RouteObject[] {
    const out: RouteObject[] = [];
    for (const m of this.enabledModules()) out.push(...m.routes);
    return out;
  }

  navItems(): ResolvedNavItem[] {
    const items: ResolvedNavItem[] = [];
    for (const m of this.enabledModules()) {
      for (const n of m.navItems) items.push({ ...n, moduleId: m.id, moduleName: m.name });
    }
    return items.sort((a, b) => a.order - b.order);
  }

  dashboardWidgets(): Widget[] {
    const out: Widget[] = [];
    for (const m of this.enabledModules()) {
      if (m.dashboardWidgets) out.push(...m.dashboardWidgets);
    }
    return out.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  }

  settingsPanels(): Array<{ moduleId: string; name: string; panel: NonNullable<AppModule['settingsPanel']> }> {
    return this.enabledModules()
      .filter((m) => m.settingsPanel)
      .map((m) => ({ moduleId: m.id, name: m.name, panel: m.settingsPanel! }));
  }

  allNavItems(): Array<NavItem & { moduleId: string }> {
    const out: Array<NavItem & { moduleId: string }> = [];
    for (const m of this.modules.values()) {
      for (const n of m.manifest.navItems) out.push({ ...n, moduleId: m.manifest.id });
    }
    return out;
  }

  /** Migrações agregadas com versões globais resolvidas (ordem estável). */
  aggregatedMigrations(): DbMigration[] {
    const out: DbMigration[] = [];
    for (const reg of this.modules.values()) {
      let v = reg.nextVersion;
      for (const m of reg.manifest.dbMigrations) {
        out.push({ ...m, version: v });
        v++;
      }
    }
    return out.sort((a, b) => a.version - b.version);
  }
}

export const registry = new ModuleRegistry();
export { enqueueOutbox };
