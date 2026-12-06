# Plano de execução — PWA offline-first (Estoque & Caixa)

App: **Gestor Local** — PWA modular, offline-first, pt-BR, BRL.

## Fases

### Fase 0 — Setup
- [x] Vite + React 18 + TS strict + Tailwind + ESLint + Vitest + Playwright + vite-plugin-pwa
- [x] Estrutura de pastas core/módulos, manifest PWA, ícones

### Fase 1 — Core
- [x] `module-registry.ts`: registro, dependências (`dependsOn`), bloqueio de desativação com dependentes, rotas/menu/widgets dinâmicos
- [x] `event-bus.ts`: pub/sub tipado com catálogo em `core/events.ts`
- [x] `db.ts`: Dexie base (meta + outbox), migrações agregadas dos módulos, `deviceId`, ULID, soft delete, version
- [x] `sync/`: interface `SyncAdapter` + `NoopSyncAdapter` + orquestração do outbox
- [x] `ui/`: shell responsivo (mobile-first), design system, toasts, modal, indicador online/offline, botão instalar PWA, aviso "Nova versão disponível"
- [x] `settings/`: configurações do negócio (nome, CNPJ/CPF, logo comprimida, tema claro/escuro) persistidas no IndexedDB
- [x] Tela de ativação/desativação de módulos
- [x] `utils/`: money (centavos), qty escalada x1000, ULID, datas pt-BR
- [x] `docs/PLANO.md` (este arquivo)
- [x] Testes: registry (dependências), outbox, money/qty/ulid

### Fase 2 — Módulo `produtos`
- [ ] CRUD produtos/serviços (nome, SKU, código de barras, categoria, unidade, preços custo/venda, foto comprimida, ativo/inativo)
- [ ] Categorias e variações opcionais
- [ ] Campo `controlaEstoque`
- [ ] Busca rápida + BarcodeDetector (fallback digitação)
- [ ] Import/export CSV
- [ ] Testes de serviço + validação Zod

### Fase 3 — Módulo `estoque` (dependsOn: produtos)
- [ ] Livro-razão: movimentações imutáveis; saldo = soma das movimentações
- [ ] Entrada (custo, fornecedor opcional, validade/lote configurável)
- [ ] Ajuste/inventário com divergência
- [ ] Estoque mínimo + alertas; custo médio ponderado
- [ ] Histórico por produto
- [ ] Relatórios: posição, valor, curva ABC, giro, abaixo do mínimo, vencendo
- [ ] Listeners `venda.finalizada` / `venda.cancelada`
- [ ] Transações atômicas + outbox

### Fase 4 — Módulo `caixa` (dependsOn: produtos)
- [ ] Sessão de caixa: abertura (fundo), sangria, suprimento, fechamento com conferência por forma de pagamento
- [ ] PDV rápido (carrinho, busca/código, desconto R$/% , qty fracionada, obs.; toque + teclado)
- [ ] Formas de pagamento configuráveis + pagamento misto + troco
- [ ] Cancelamento com motivo → eventos (estorna estoque via bus)
- [ ] Recibo não fiscal (impressão 58/80mm/A4 + Web Share)
- [ ] Relatórios: vendas por período/forma/produto, ticket médio, fechamentos
- [ ] Venda atômica em única transação Dexie

### Fase 5 — Módulos opcionais
- [ ] `fornecedores` + `compras`
- [ ] `clientes` (fiado/crediário)
- [ ] `financeiro`
- [ ] `relatorios`
- [ ] `usuarios` (PIN PBKDF2/Web Crypto)
- [ ] `backup` (JSON, criptografia opcional)
- [ ] `etiquetas`

### Fase 6 — Qualidade final
- [ ] e2e Playwright offline completo
- [ ] Lighthouse ≥ 90 (PWA/Perf/A11y)
- [ ] Docs finais: ARQUITETURA, EVENTOS, SYNC, CRIANDO_MODULO, DECISIONS, README

## Registro de qualidade por fase
| Fase | build | lint | typecheck | testes | commit |
|------|-------|------|-----------|--------|--------|
| 1    | ✅    | ✅   | ✅        | ✅     | ✅     |
