import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/** Data/hora ISO (UTC) atual. */
export function nowIso(): string {
  return new Date().toISOString();
}

/** Formata data ISO como "dd/MM/yyyy HH:mm". */
export function formatDateTime(iso: string): string {
  try {
    return format(parseISO(iso), 'dd/MM/yyyy HH:mm', { locale: ptBR });
  } catch {
    return iso;
  }
}

/** Formata data ISO como "dd/MM/yyyy". */
export function formatDate(iso: string): string {
  try {
    return format(parseISO(iso), 'dd/MM/yyyy', { locale: ptBR });
  } catch {
    return iso;
  }
}

/** yyyy-MM-dd local (para inputs type=date). */
export function toDateInputValue(d: Date = new Date()): string {
  return format(d, 'yyyy-MM-dd');
}

/** Converte valor de input type=date (yyyy-MM-dd) para ISO no início do dia local. */
export function fromDateInputValue(value: string): string {
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

/** Intervalo [início do dia, fim do dia] em ISO a partir de dois valores yyyy-MM-dd. */
export function dateRangeToIso(start: string, end: string): { from: string; to: string } {
  const from = new Date(`${start}T00:00:00`);
  const to = new Date(`${end}T23:59:59.999`);
  return { from: from.toISOString(), to: to.toISOString() };
}
