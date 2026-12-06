/**
 * Dexie (IndexedDB) como fonte da verdade.
 * O core define as tabelas base (meta + outbox). Cada módulo adiciona suas
 * tabelas via `DbMigration` registrada no module-registry — o schema é
 * agregado dinamicamente e versionado deterministicamente.
 */
import { type Table } from 'dexie';
import type { BaseRecord, DbMigration, OutboxEntry } from './types';
import { ulid } from './utils/id';
import { nowIso } from './utils/dates';

interface MetaRow {
  key: string;
  value: unknown;
}

interface OutboxRow extends OutboxEntry {}

class AppDatabase extends Dexie {
  meta!: Table<MetaRow, string>;
  outbox!: Table<OutboxRow, string>;

  constructor(name = 'gestor-local') {
    super(name);
    // Versão 1: tabelas do core.
    this.version(1).stores({
      meta: 'key',
      outbox: 'id, at, module, table',
    });
  }
}

let _db: AppDatabase | null = null;

/** Nome do banco em testes pode variar para isolar fake-indexeddb. */
export function initDb(name?: string): AppDatabase {
  _db = new AppDatabase(name ?? 'gestor-local');
  return _db;
}

export function getDb(): AppDatabase {
  if (!_db) _db = new AppDatabase();
  return _db;
}

/** Aplica as migrações agregadas dos módulos ativos sobre a instância Dexie. */
export async function applyMigrations(db: AppDatabase, migrations: DbMigration[]): Promise<void> {
  // Ordena por (módulo já vem agrupado pelo registry), aplica sequencialmente.
  for (const m of migrations) {
    const target = m.version + 1; // versão 1 é do core
    try {
      db.version(target).stores(m.tables);
    } catch (err) {
      console.error(`[db] falha ao aplicar migração v${m.version}:`, err);
      throw new Error(
        `Erro na migração de banco (versão ${m.version}). Verifique os dados salvos neste dispositivo.`
      );
    }
  }
  await db.open().catch((err) => {
    console.error('[db] falha ao abrir IndexedDB:', err);
    throw new Error('Não foi possível abrir o banco local (IndexedDB). Desative o modo privado ou libere espaço.');
  });
}

/** Registra uma mudança no outbox. DEVE ser chamado dentro de uma transação Dexie. */
export async function enqueueOutbox(
  entry: Omit<OutboxEntry, 'id' | 'at'>
): Promise<void> {
  await getDb().outbox.add({ ...entry, id: ulid(), at: nowIso() });
}

/** Helpers para carimpar campos comuns de BaseRecord. */
export function stampNew<T extends Partial<BaseRecord>>(
  data: Omit<T, keyof BaseRecord | 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'version' | 'deviceId'> & Partial<BaseRecord>,
  deviceId: string
): T {
  const now = nowIso();
  return {
    ...(data as object),
    id: data.id ?? ulid(),
    createdAt: data.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
    version: 1,
    deviceId,
  } as T;
}

export function stampUpdate<T extends BaseRecord>(current: T, changes: Partial<T>): T {
  return {
    ...current,
    ...changes,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
    version: current.version + 1,
  };
}

export function stampSoftDelete<T extends BaseRecord>(current: T): T {
  return stampUpdate(current, { deletedAt: nowIso() } as Partial<T>);
}

/** Contagem de itens pendentes no outbox. */
export async function outboxCount(): Promise<number> {
  return getDb().outbox.count();
}

/** Limpa o outbox (usado após sync futura bem-sucedida). */
export async function clearOutbox(ids?: string[]): Promise<void> {
  if (ids) await getDb().outbox.bulkDelete(ids);
  else await getDb().outbox.clear();
}

export type { AppDatabase };
