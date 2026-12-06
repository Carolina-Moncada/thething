/**
 * Tipos base compartilhados pelo core e por todos os módulos.
 */
import type { Dexie } from 'dexie';
import type { RouteObject } from 'react-router-dom';
import type { ComponentType, ReactNode } from 'react';

// ---- Registro comum a todos os registros ----------------------------------

/** Campos obrigatórios em TODOS os registros persistidos. */
export interface BaseRecord {
  id: string; // ULID gerado no cliente
  createdAt: string; // ISO
  updatedAt: string; // ISO
  deletedAt: string | null; // soft delete (null = ativo)
  deviceId: string; // dispositivo de origem
  version: number; // incrementa a cada update (LWW por campo na sync futura)
}

// ---- Banco / migrações ------------------------------------------------------

export type DbSchemaPatch = Record<string, string>;

/** Migração de uma versão do schema Dexie de um módulo. */
export interface DbMigration {
  /** número da versão do módulo (incremental, começa em 1) */
  version: number;
  /** nome legível da migração */
  name?: string;
  /** definição de tabelas/índices (sintaxe Dexie Schema) */
  tables: DbSchemaPatch;
}

export interface Db {
  dexie: Dexie;
}

// ---- Permissões -------------------------------------------------------------

export interface Permission {
  id: string; // ex.: "caixa.fechar"
  label: string; // rótulo em pt-BR
}

// ---- Navegação --------------------------------------------------------------

export interface NavItem {
  /** caminho da rota, ex.: "/produtos" */
  path: string;
  label: string;
  /** id de ícone do design system (core/ui/icons) */
  icon: string;
  /** ordem de exibição (menor primeiro) */
  order: number;
  /** permissão necessária para exibir (opcional) */
  permission?: string;
  /** agrupador no menu (opcional) */
  group?: string;
}

// ---- Widgets de dashboard ---------------------------------------------------

export interface Widget {
  id: string;
  title: string;
  component: ComponentType;
  order?: number;
}

// ---- Eventos ----------------------------------------------------------------

export type EventHandler = (payload: unknown, meta: EventMeta) => void | Promise<void>;

export interface EventMeta {
  eventId: string;
  moduleFrom: string;
  at: string; // ISO
}

// ---- Contexto do módulo -----------------------------------------------------

export interface OutboxEntry {
  id: string;
  module: string;
  table: string;
  recordId: string;
  op: 'insert' | 'update' | 'delete';
  at: string;
}

/** Serviços expostos pelo core para os módulos. */
export interface CoreServices {
  db: Db;
  emit(event: string, payload?: unknown): void;
  on(event: string, handler: EventHandler): () => void;
  /** Registra uma mudança no outbox DENTRO da transação Dexie corrente. */
  enqueueOutbox(entry: Omit<OutboxEntry, 'id' | 'at'>): Promise<void>;
  toast(message: string, kind?: 'info' | 'success' | 'error'): void;
}

export interface ModuleContext extends CoreServices {
  moduleId: string;
  settings: BusinessSettings;
}

// ---- Configurações do negócio -----------------------------------------------

export type ThemeMode = 'light' | 'dark' | 'system';

export interface BusinessSettings {
  nome: string;
  cnpjCpf: string;
  telefone: string;
  endereco: string;
  logoDataUrl: string | null;
  tema: ThemeMode;
  /** flags de módulos habilitados: id -> boolean */
  modules: Record<string, boolean>;
  /** extensões livres por módulo */
  moduleSettings: Record<string, Record<string, unknown>>;
}

export const DEFAULT_SETTINGS: BusinessSettings = {
  nome: 'Meu Negócio',
  cnpjCpf: '',
  telefone: '',
  endereco: '',
  logoDataUrl: null,
  tema: 'system',
  modules: {},
  moduleSettings: {},
};

// ---- Contrato de módulo -------------------------------------------------------

export interface ModuleEventSpec {
  emits: string[];
  listens: Record<string, EventHandler>;
}

export interface AppModule {
  id: string; // ex.: "estoque"
  name: string;
  version: string;
  description?: string;
  icon?: string;
  dependsOn?: string[]; // ex.: ["produtos"]
  dbMigrations: DbMigration[];
  routes: RouteObject[]; // rotas lazy-loaded (code splitting)
  navItems: NavItem[]; // itens do menu
  permissions?: Permission[]; // permissões declaradas
  settingsPanel?: ComponentType;
  dashboardWidgets?: Widget[]; // cards opcionais na home
  events?: ModuleEventSpec;
  onInstall?(ctx: ModuleContext): Promise<void>;
  onEnable?(ctx: ModuleContext): Promise<void>;
  onDisable?(ctx: ModuleContext): Promise<void>;
}

/** Item de menu resolvido (usado pelo shell). */
export interface ResolvedNavItem extends NavItem {
  moduleId: string;
  moduleName: string;
}

export type IconComponent = (props: { className?: string; children?: ReactNode }) => ReactNode;
