/**
 * Orquestração da fila outbox. Offline-first: empurra apenas quando online
 * e um adapter real estiver configurado. Com NoopSyncAdapter, nada acontece
 * e os dados permanecem seguros no IndexedDB.
 */
import { getDb } from '../db';
import { getSyncAdapter } from './types';
import type { OutboxEntry } from '../types';

const BATCH = 50;

export interface SyncRunSummary {
  attempted: number;
  acked: number;
  pulled: number;
  errors: string[];
}

export async function runSyncCycle(): Promise<SyncRunSummary> {
  const summary: SyncRunSummary = { attempted: 0, acked: 0, pulled: 0, errors: [] };
  if (!navigator.onLine) return summary;

  const adapter = getSyncAdapter();
  const db = getDb();

  // ---- PUSH -----------------------------------------------------------
  let entries: OutboxEntry[] = [];
  try {
    entries = await db.outbox.orderBy('at').limit(BATCH).toArray();
  } catch (err) {
    summary.errors.push(`Falha ao ler outbox: ${String(err)}`);
    return summary;
  }
  if (entries.length > 0 && adapter.id !== 'none') {
    summary.attempted = entries.length;
    const res = await adapter.push(entries);
    if (res.ok) {
      if (res.ackedIds.length > 0) await db.outbox.bulkDelete(res.ackedIds);
      summary.acked = res.ackedIds.length;
    } else {
      summary.errors.push(res.error ?? 'Falha no envio de dados.');
    }
  }

  // ---- PULL -----------------------------------------------------------
  if (adapter.id !== 'none') {
    const meta = await db.meta.get('sync.since');
    const res = await adapter.pull(meta ? String(meta.value) : null);
    if (res.ok) {
      summary.pulled = res.changes.length;
      await db.meta.put({ key: 'sync.since', value: res.since });
    } else {
      summary.errors.push(res.error ?? 'Falha ao buscar dados remotos.');
    }
  }

  return summary;
}
