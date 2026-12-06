/**
 * Testes do outbox + SyncAdapter (Noop) com fake-indexeddb.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { initDb, getDb, enqueueOutbox, stampNew, stampUpdate, stampSoftDelete, outboxCount } from '../db';
import { NoopSyncAdapter, mergeLww, setSyncAdapter } from '../sync/types';
import { runSyncCycle } from '../sync/outbox';

describe('outbox + db base', () => {
  beforeEach(async () => {
    const db = initDb(`test-outbox-${Math.random().toString(36).slice(2)}`);
    await db.open();
  });

  it('toda mudança pode ser registrada no outbox', async () => {
    await enqueueOutbox({ module: 'produtos', table: 'produtos', recordId: 'P1', op: 'insert' });
    await enqueueOutbox({ module: 'caixa', table: 'vendas', recordId: 'V1', op: 'update' });
    expect(await outboxCount()).toBe(2);
    const rows = await getDb().outbox.toArray();
    expect(rows.every((r) => r.id && r.at)).toBe(true);
  });

  it('stampNew preenche campos obrigatórios (id, datas, deviceId, version)', async () => {
    const rec = stampNew<{ id: string; nome: string } & Record<string, unknown>>(
      { nome: 'Café' } as never,
      'DEV1'
    );
    expect(rec.id).toHaveLength(26);
    expect(rec.createdAt).toBeTypeOf('string');
    expect(rec.deletedAt).toBeNull();
    expect(rec.deviceId).toBe('DEV1');
    expect(rec.version).toBe(1);

    const upd = stampUpdate(rec as never, { nome: 'Café moído' } as never) as never as { version: number };
    expect(upd.version).toBe(2);

    const del = stampSoftDelete(rec as never) as never as { deletedAt: string | null };
    expect(del.deletedAt).toBeTruthy();
  });

  it('NoopSyncAdapter nunca sincroniza e runSyncCycle não falha offline/sem adapter', async () => {
    setSyncAdapter(new NoopSyncAdapter());
    await enqueueOutbox({ module: 'produtos', table: 'produtos', recordId: 'P2', op: 'insert' });
    const summary = await runSyncCycle();
    expect(summary.errors).toEqual([]);
    // nada é acked sem adapter real — dados permanecem no dispositivo
    expect(await outboxCount()).toBe(1);
  });

  it('mergeLww mantém campo mais recente por updatedAt', () => {
    const local = { nome: 'A', preco: 100, updatedAt: '2026-01-02T00:00:00Z' };
    const remote = { nome: 'B', preco: 200, updatedAt: '2026-01-01T00:00:00Z' };
    expect(mergeLww(local, remote).nome).toBe('A');
    const newerRemote = { ...remote, updatedAt: '2026-01-03T00:00:00Z' };
    expect(mergeLww(local, newerRemote).nome).toBe('B');
  });
});
