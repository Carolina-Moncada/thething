/**
 * Quantidades fracionadas SEMPRE como inteiros escalados.
 * Escala padrão: 3 casas decimais (ex.: 1,235 kg -> 1235 unidades internas).
 * Isso evita floats em cálculos críticos.
 */
export const QTY_SCALE = 1000;

/** Converte "1,235" (entrada do usuário) para quantidade escalada (1235). */
export function parseQty(input: string | number): number {
  if (typeof input === 'number') return Math.round(input * QTY_SCALE);
  const clean = input.trim().replace(',', '.');
  const n = Number(clean);
  if (Number.isNaN(n)) return NaN;
  return Math.round(n * QTY_SCALE);
}

/** Converte quantidade escalada para texto legível (sem zeros à direita). */
export function formatQty(qtyScaled: number, decimals = 3): string {
  const n = qtyScaled / QTY_SCALE;
  return n.toLocaleString('pt-BR', { maximumFractionDigits: decimals });
}

/** Multiplica preço unitário (centavos) por quantidade escalada -> total em centavos. */
export function multiplyPriceQty(priceCents: number, qtyScaled: number): number {
  return Math.round((priceCents * qtyScaled) / QTY_SCALE);
}
