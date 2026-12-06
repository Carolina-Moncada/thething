# Decisões de arquitetura (ADR resumido)

## D1 — Dexie como fonte da verdade, sem backend obrigatório
Toda leitura/escrita ocorre no IndexedDB. A UI nunca espera rede. Sincronização
futura é plugável via `SyncAdapter` (docs/SYNC.md); a implementação padrão é
`NoopSyncAdapter`.

## D2 — Dinheiro sempre em centavos inteiros; quantidades escaladas x1000
`src/core/utils/money.ts` e `qty.ts`. Nunca float para valores monetários.
Quantidades fracionadas (kg, l) são inteiros com 3 casas decimais escaladas.

## D3 — IDs ULID gerados no cliente
Ordenáveis por tempo, sem coordenação entre dispositivos (`utils/id.ts`).
Todo registro tem `id, createdAt, updatedAt, deletedAt, deviceId, version`
(soft delete + version para last-write-wins).

## D4 — Migrações de módulos agregadas no bootstrap
O core abre o banco UMA vez com todas as tabelas conhecidas dos módulos
registrados em `app.config.ts`, numerando versões globalmente (core = v1).
Desativar um módulo não remove tabelas nem dados — apenas oculta rotas/menu
e cancela listeners. Isso torna habilitar/desabilitar instantâneo e seguro.

## D5 — Registry singleton com factory de contexto
`registry.setContextFactory(makeModuleContext)` evita ciclo circular
core ↔ settings e permite testar o registry isolado.

## D6 — Eventos: nomes com domínio (`venda.finalizada`)
Catálogo tipado em `src/core/events.ts` + documentação em docs/EVENTOS.md.
Módulos nunca importam uns dos outros; comunicação só por event bus ou
`ctx.getService(...)` exposto via registry.

## D7 — Estoque como livro-razão (movimentações imutáveis)
Saldo é SEMPRE derivado da soma das movimentações; nunca editado direto.
Movimentações são aditivas → sem conflito na sync futura.

## D8 — Vendas atômicas em transação única
Uma venda grava venda + itens + pagamentos + movimentações de estoque + outbox
em uma única transação Dexie. Falha qualquer = nada gravado.
Detalhe: o estoque reage ao evento `venda.finalizada` ASSÍNCRONO pelo bus
(integração opcional); se o módulo estoque estiver desativado, nada acontece —
o caixa funciona normalmente (critério de aceite).

## D9 — PWA: registerType 'prompt'
Atualizações nunca recarregam sozinhas: usuário vê "Nova versão disponível"
e escolhe recarregar; dados IndexedDB não são tocados pelo SW.

## D10 — Tema claro/escuro via classe `dark` do Tailwind
Preferência persistida nas configurações; `system` escuta prefers-color-scheme.

## D11 — Impressão de cupom via CSS @media print
Sem geração de PDF server-side; botão usa window.print() com larguras 58/80mm/A4
e Web Share API quando disponível.

## D12 — BarcodeDetector com fallback de digitação
API ainda não suportada em todos os navegadores (iOS Safari). Fluxo: tenta
câmera; se indisponível, foco em campo de digitação (leitores USB funcionam).

## D13 — Testes unitários com fake-indexeddb
Serviços críticos rodam contra IndexedDB falso em Node/jsdom, validando
transações reais do Dexie.

## D14 — LGPD / privacidade
Nenhum dado sai do dispositivo; sem telemetria. Backup exportável é decisão do
usuário. PIN de usuários (módulo usuarios) será armazenado com PBKDF2/Web Crypto.
