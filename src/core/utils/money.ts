/**
 * Dinheiro SEMPRE em centavos (inteiros). Nunca usar float para valores monetários.
 */

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Formata centavos como moeda BRL. Ex.: 12345 -> "R$ 123,45" */
export function formatCents(cents: number): string {
  return fmt.format((cents || 0) / 100);
}

/** Converte reais (string do usuário ou número) para centavos inteiros. */
export function toCents(value: string | number): number {
  if (typeof value === 'number') {
    return Math.round(value * 100);
  }
  const clean = value.trim().replace(/\./g, '').replace(',', '.');
  const n = Number(clean);
  if (Number.isNaN(n)) return NaN;
  return Math.round(n * 100);
}

/** Arredondamento half-up seguro para percentuais sobre centavos. */
export function roundHalfUp(n: number): number {
  return Math.sign(n) * Math.round(Math.abs(n));
}

/** Aplica desconto percentual sobre um total em centavos (retorna o valor do desconto, positivo). */
export function percentDiscount(totalCents: number, percent: number): number {
  if (percent <= 0) return 0;
  if (percent >= 100) return totalCents;
  return roundHalfUp((totalCents * percent) / 100);
}

/**
 * Divide um total em centavos em N partes inteiras que somam exatamente o total
 * (usado para pagamento misto/dividido).
 */
export function splitCents(totalCents: number, parts: number): number[] {
  if (parts <= 0) return [];
  const base = Math.floor(totalCents / parts);
  const rem = totalCents - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < rem ? 1 : 0));
}

/** Soma centavos com segurança de inteiros. */
export function sumCents(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}
