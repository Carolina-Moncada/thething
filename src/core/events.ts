/**
 * Catálogo de eventos do sistema (fonte única de nomes/payloads).
 * O catálogo documentado está em docs/EVENTOS.md — mantenha os dois em sincronia.
 */

// ---- produtos -----------------------------------------------------------------

export interface ProdutoChangedPayload {
  produtoId: string;
  nome: string;
  controlaEstoque: boolean;
  ativo: boolean;
}

// ---- caixa -> estoque ------------------------------------------------------------

export interface VendaItemPayload {
  itemId: string;
  produtoId: string;
  nome: string;
  /** quantidade escalada (x1000) */
  qty: number;
  /** preço unitário final (centavos, com desconto aplicado) */
  unitPriceCents: number;
  totalCents: number;
}

export interface VendaFinalizadaPayload {
  vendaId: string;
  sessaoId: string;
  itens: VendaItemPayload[];
  totalCents: number;
  finalizadaEm: string; // ISO
}

export interface VendaCanceladaPayload {
  vendaId: string;
  sessaoId: string;
  motivo: string;
  itens: VendaItemPayload[];
  canceladaEm: string; // ISO
}

// ---- caixa -------------------------------------------------------------------------

export interface CaixaAbertoPayload {
  sessaoId: string;
  fundoInicialCents: number;
  abertoEm: string;
}

export interface CaixaFechadoPayload {
  sessaoId: string;
  abertoEm: string;
  fechadoEm: string;
  esperadoCents: number;
  contadoCents: number;
  diferencaCents: number;
}

export interface SangriaSuprimentoPayload {
  lancamentoId: string;
  sessaoId: string;
  tipo: 'sangria' | 'suprimento';
  valorCents: number;
  motivo: string;
  em: string;
}

// ---- estoque ------------------------------------------------------------------------

export interface EstoqueBaixoPayload {
  produtoId: string;
  nome: string;
  saldo: number; // qty escalada
  minimo: number; // qty escalada
}

// ---- módulos / core -------------------------------------------------------------------

export interface ModuleToggledPayload {
  moduleId: string;
  enabled: boolean;
}

// Mapa tipado usado pelo emitTyped/onTyped
export interface EventCatalog {
  'produto.criado': ProdutoChangedPayload;
  'produto.atualizado': ProdutoChangedPayload;
  'produto.desativado': ProdutoChangedPayload;
  'venda.finalizada': VendaFinalizadaPayload;
  'venda.cancelada': VendaCanceladaPayload;
  'caixa.aberto': CaixaAbertoPayload;
  'caixa.fechado': CaixaFechadoPayload;
  'caixa.sangria': SangriaSuprimentoPayload;
  'caixa.suprimento': SangriaSuprimentoPayload;
  'estoque.movimentada': { movimentacaoId: string; produtoId: string; tipo: string; qty: number };
  'estoque.baixo': EstoqueBaixoPayload;
  'modulo.habilitado': ModuleToggledPayload;
  'modulo.desabilitado': ModuleToggledPayload;
}

export type EventName = keyof EventCatalog;
