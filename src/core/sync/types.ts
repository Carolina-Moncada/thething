/**
 * Interface de sincronização (padrão outbox).
 * Nenhuma implementação real é obrigatória offline; o app usa NoopSyncAdapter.
 * Ver docs/SYNC.md para plugar Supabase/Firebase/API própria.
 */
import type { OutboxEntry } from '../types';

export interface PushResult {
  ok: boolean;
  /** ids de entradas do outbox confirmadas pelo servidor */
  ackedIds: string[];
  error?: string;
}

export interface PullResult<T = Record<string, unknown>> {
  ok: boolean;
  /** registros remotos alterados desde `since` */
  changes: Array<{ table: string; record: T & { id: string; updatedAt: string } }>;
  /** cursor para o próximo pull */
  since: string;
  error?: string;
}

/** Conflito detectado no pull; estratégia padrão: last-write-wins por campo. */
export interface ConflictInfo {
  table: string;
  localId: string;
  local: Record<string, unknown>;
  remote: Record<string, unknown>;
}

export interface SyncAdapter {
  readonly id: string;
  /** Envia mudanças pendentes do outbox. */
  push(entries: OutboxEntry[]): Promise<PushResult>;
  /** Busca mudanças remotas desde o último cursor. */
  pull(since: string | null): Promise<PullResult>;
  /**
   * Resolve conflito entre registro local e remoto.
   * Estratégia padrão: last-write-wins por campo (comparando updatedAt).
   * Movimentações de estoque são aditivas/imutáveis — nunca há conflito nelas.
   */
  resolveConflict(conflict: ConflictInfo): 'local' | 'remote' | 'merge';
}

/** Implementação padrão: nunca sincroniza (100% local). */
export class NoopSyncAdapter implements SyncAdapter {
  readonly id = 'none';
  async push(): Promise<PushResult> {
    return { ok: true, ackedIds: [] };
  }
  async pull(): Promise<PullResult> {
    return { ok: true, changes: [], since: new Date().toISOString() };
  }
  resolveConflict(): 'local' | 'remote' {
    return 'local';
  }
}

let _adapter: SyncAdapter = new NoopSyncAdapter();

export function setSyncAdapter(adapter: SyncAdapter): void {
  _adapter = adapter;
}

export function getSyncAdapter(): SyncAdapter {
  return _adapter;
}

/** Last-write-wins por campo (utilitário reutilizável por adapters reais). */
export function mergeLww(
  local: Record<string, unknown>,
  remote: Record<string, unknown>
): Record<string, unknown> {
  const localAt = String(local.updatedAt ?? '');
  const remoteAt = String(remote.updatedAt ?? '');
  if (remoteAt <= localAt) return local;
  return { ...local, ...remote, updatedAt: remoteAt };
}
