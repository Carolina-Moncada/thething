import { describe, it, expect } from 'vitest';
import { formatCents, toCents, splitCents, percentDiscount, sumCents } from '../money';
import { parseQty, multiplyPriceQty, formatQty } from '../qty';
import { ulid, ulidTime } from '../id';

describe('money (centavos)', () => {
  it('converte entrada do usuário para centavos sem float residual', () => {
    expect(toCents('10,50')).toBe(1050);
    expect(toCents('1.234,56')).toBe(123456);
    expect(Number.isInteger(toCents('0,1'))).toBe(true);
  });

  it('formata BRL', () => {
    expect(formatCents(123456)).toContain('1.234,56');
    expect(formatCents(0)).toContain('0,00');
  });

  it('divide total em N partes que somam exatamente o total', () => {
    const parts = splitCents(1000, 3);
    expect(parts).toEqual([334, 333, 333]);
    expect(sumCents(parts)).toBe(1000);
    const p2 = splitCents(1, 4);
    expect(sumCents(p2)).toBe(1);
  });

  it('desconto percentual arredonda half-up e limita a 100%', () => {
    expect(percentDiscount(1000, 15)).toBe(150);
    expect(percentDiscount(999, 33)).toBe(330); // 329,67 -> 330
    expect(percentDiscount(500, 100)).toBe(500);
    expect(percentDiscount(500, 0)).toBe(0);
  });
});

describe('qty escalada (x1000)', () => {
  it('parse fracionado pt-BR', () => {
    expect(parseQty('1,235')).toBe(1235);
    expect(parseQty('2')).toBe(2000);
  });

  it('multiplica preço x qty com inteiros', () => {
    expect(multiplyPriceQty(1550, 1500)).toBe(2325); // R$15,50 * 1,5kg
    expect(multiplyPriceQty(999, 333)).toBe(333); // round(332,667)
  });

  it('formata quantidade', () => {
    expect(formatQty(1235)).toBe('1,235');
    expect(formatQty(2000)).toBe('2');
  });
});

describe('ulid', () => {
  it('gera ids únicos, ordenáveis e com 26 chars', () => {
    const a = ulid();
    const b = ulid();
    expect(a).toHaveLength(26);
    expect(a).not.toBe(b);
    expect(b > a || a > b).toBe(true);
    expect(typeof ulidTime(a)).toBe('number');
  });
});
