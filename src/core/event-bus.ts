/**
 * Event bus tipado (pub/sub) — única forma permitida de módulos conversarem
 * entre si (além de serviços expostos via registry).
 *
 * O catálogo completo de eventos e payloads está em docs/EVENTOS.md.
 */
import type { EventHandler, EventMeta } from '../types';
import { ulid } from '../utils/id';
import { nowIso } from '../utils/dates';

type Listener = { handler: EventHandler; moduleId: string };

class EventBus {
  private listeners = new Map<string, Set<Listener>>();

  /** Assina um evento. Retorna função de cancelamento. */
  on(event: string, handler: EventHandler, moduleId = 'core'): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const listener: Listener = { handler, moduleId };
    set.add(listener);
    return () => set!.delete(listener);
  }

  /** Publica um evento. Handlers são chamados de forma assíncrona isolada
   * (erro em um listener não derruba os demais nem quem publicou). */
  emit(event: string, payload: unknown = {}, moduleFrom = 'core'): EventMeta {
    const meta: EventMeta = { eventId: ulid(), moduleFrom, at: nowIso() };
    const set = this.listeners.get(event);
    if (set) {
      for (const l of [...set]) {
        try {
          const r = l.handler(payload, meta);
          if (r && typeof r.then === 'function') {
            r.catch((err) => console.error(`[event-bus] erro no listener de "${event}" (${l.moduleId}):`, err));
          }
        } catch (err) {
          console.error(`[event-bus] erro no listener de "${event}" (${l.moduleId}):`, err);
        }
      }
    }
    return meta;
  }

  /** Remove todos os listeners de um módulo (usado ao desabilitar). */
  offModule(moduleId: string): void {
    for (const set of this.listeners.values()) {
      for (const l of [...set]) {
        if (l.moduleId === moduleId) set.delete(l);
      }
    }
  }

  /** Lista eventos com listeners ativos (diagnóstico). */
  activeEvents(): string[] {
    const out: string[] = [];
    for (const [ev, set] of this.listeners.entries()) {
      if (set.size > 0) out.push(ev);
    }
    return out;
  }

  /** Limpa tudo (apenas testes). */
  clear(): void {
    this.listeners.clear();
  }
}

export const eventBus = new EventBus();
export type { EventBus };
