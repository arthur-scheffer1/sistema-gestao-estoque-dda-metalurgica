# Modelo de dados

Baseado em `prototipo/src/types.ts`, com os ajustes exigidos por `regras-de-negocio.md`.
Banco: **MySQL 8**. Migrations com **Flyway** (`backend/src/main/resources/db/migration`).
IDs: `BIGINT AUTO_INCREMENT`. Datas: `DATETIME` em America/Sao_Paulo (ou `TIMESTAMP` UTC convertido; escolha um e documente no README).

## fornecedor

| Campo | Tipo | Regras |
|---|---|---|
| id | BIGINT PK | |
| nome | VARCHAR(150) | obrigatório (razão social) |
| cnpj | CHAR(14) | obrigatório, **único**, somente dígitos |
| contato | VARCHAR(100) | opcional |
| email | VARCHAR(150) | opcional, formato válido |
| telefone | VARCHAR(20) | opcional |
| cidade | VARCHAR(100) | opcional |
| uf | CHAR(2) | opcional |
| criado_em / atualizado_em | DATETIME | auditoria |

## item

| Campo | Tipo | Regras |
|---|---|---|
| id | BIGINT PK | |
| codigo | VARCHAR(40) | obrigatório, **único**, maiúsculas |
| nome | VARCHAR(150) | obrigatório |
| descricao | VARCHAR(500) | opcional |
| categoria | VARCHAR(30) | obrigatória; valores de RN10 |
| tipo | VARCHAR(20) | `MATERIAL` / `PRODUTO` / `INSUMO` |
| fornecedor_id | BIGINT FK → fornecedor | obrigatório, `ON DELETE RESTRICT` |
| quantidade | INT | ≥ 0, **só alterada por movimentação** |
| estoque_minimo | INT | ≥ 0 |
| ativo | BOOLEAN | default `true` (soft delete) |
| criado_em / atualizado_em | DATETIME | auditoria |

`situacao` **não** é coluna: é calculada (RN03) e devolvida nos DTOs.

## usuario

| Campo | Tipo | Regras |
|---|---|---|
| id | BIGINT PK | |
| nome | VARCHAR(120) | obrigatório |
| email | VARCHAR(150) | obrigatório, **único** (é o login) |
| senha_hash | VARCHAR(100) | BCrypt |
| perfil | VARCHAR(20) | `ADMINISTRADOR` / `OPERADOR` / `VISUALIZADOR` |
| status | VARCHAR(10) | `ATIVO` / `INATIVO` |
| criado_em / atualizado_em | DATETIME | auditoria |

## movimentacao (imutável)

| Campo | Tipo | Regras |
|---|---|---|
| id | BIGINT PK | |
| item_id | BIGINT FK → item | `ON DELETE RESTRICT` |
| tipo | VARCHAR(10) | `ENTRADA` / `SAIDA` |
| quantidade | INT | > 0 |
| data_hora | DATETIME | não pode ser futura |
| usuario_id | BIGINT FK → usuario | usuário autenticado |
| saldo_antes | INT | calculado no servidor |
| saldo_depois | INT | calculado no servidor, ≥ 0 |
| observacao | VARCHAR(255) | opcional (ex.: "NF 00234", "OP 845") |
| criado_em | DATETIME | |

Índices: `movimentacao(data_hora)`, `movimentacao(item_id, data_hora)`, `movimentacao(usuario_id)`, `item(categoria)`, `item(fornecedor_id)`.

## Seed (migration separada, ex.: `V2__seed.sql`)

Use **exatamente** os dados de `prototipo/src/data/mock.ts`:
- 5 fornecedores, 12 itens, 5 usuários, 12 movimentações.
- **Datas das movimentações:** desloque para os **últimos 7 dias** em relação à data de execução (o mock está em setembro/2026 e por isso o gráfico do dashboard aparecia vazio). Se for difícil em SQL puro, faça o seed por um `CommandLineRunner` no perfil `dev`.
- Os saldos `saldo_antes`/`saldo_depois` do mock devem bater com a `quantidade` final de cada item.
- **Senhas:** o admin (`admin@ddametalurgica.com.br`) recebe a senha da variável `ADMIN_SENHA_INICIAL`. Os demais usuários do seed recebem a senha de `SEED_SENHA_PADRAO` (só no perfil `dev`).
- A usuária **Carla Rocha** fica INATIVO (já é assim no mock): serve para testar o bloqueio de login.
