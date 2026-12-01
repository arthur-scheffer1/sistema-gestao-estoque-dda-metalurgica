# Proposta de endpoints REST

> A documentação oficial da API implementada está em [`openapi.yaml`](../openapi.yaml) (gerado a partir do código).

- Prefixo: `/api`. JSON. Autenticação: `Authorization: Bearer <jwt>` (exceto login).
- Listagens paginadas retornam `{ conteudo: [], pagina, tamanho, totalElementos, totalPaginas }`.
- Parâmetros de paginação: `page` (0-based), `size` (padrão 8, igual ao protótipo), `sort`.
- Erros: `{ status, erro, mensagem, campos }`.
- Swagger UI em `/swagger-ui.html`.

Legenda de perfis: **A** = Administrador, **O** = Operador, **V** = Visualizador.

## Autenticação

| Método | Rota | Perfis | Descrição |
|---|---|---|---|
| POST | `/api/auth/login` | público | `{ email, senha }` → `{ token, expiraEm, usuario }` |
| GET | `/api/auth/me` | A O V | dados do usuário logado |

## Dashboard

| GET | `/api/dashboard` | A O V | indicadores de RN09 |
|---|---|---|---|

## Itens

| Método | Rota | Perfis | Descrição |
|---|---|---|---|
| GET | `/api/itens` | A O V | filtros: `busca`, `categoria`, `fornecedorId`, `situacao` + paginação |
| GET | `/api/itens/{id}` | A O V | detalhe (inclui `situacao`, `margem`, nome do fornecedor) |
| GET | `/api/itens/opcoes` | A O | lista leve `{id, codigo, nome, quantidade, estoqueMinimo}` de itens ativos, para o select da movimentação |
| POST | `/api/itens` | A | cria; `quantidadeInicial` opcional gera ENTRADA "Saldo inicial" (RN01) |
| PUT | `/api/itens/{id}` | A | edita (sem quantidade) |
| PATCH | `/api/itens/{id}/estoque-minimo` | A | `{ estoqueMinimo }` — altera só o estoque mínimo |
| DELETE | `/api/itens/{id}` | A | exclui ou inativa (RN04); resposta diz qual dos dois aconteceu |
| GET | `/api/categorias` | A O V | lista fixa (RN10) |

## Fornecedores

| Método | Rota | Perfis | Descrição |
|---|---|---|---|
| GET | `/api/fornecedores` | A O V | `busca` (nome, CNPJ, cidade) + paginação |
| GET | `/api/fornecedores/opcoes` | A O V | lista leve para selects/filtros |
| GET | `/api/fornecedores/{id}` | A O V | detalhe |
| POST | `/api/fornecedores` | A | cria |
| PUT | `/api/fornecedores/{id}` | A | edita |
| DELETE | `/api/fornecedores/{id}` | A | 409 se houver itens vinculados (RN04) |

## Movimentações

| Método | Rota | Perfis | Descrição |
|---|---|---|---|
| GET | `/api/movimentacoes` | A O V | filtros: `busca`, `tipo`, `itemId`, `usuarioId`, `dataInicio`, `dataFim` + paginação (ordem: mais recentes primeiro) |
| POST | `/api/movimentacoes` | A O | `{ itemId, tipo, quantidade, dataHora, observacao }` → movimentação criada com `saldoAntes`/`saldoDepois`; 422 se saldo insuficiente |

Sem PUT/DELETE: histórico imutável (RN02).

## Alertas

| GET | `/api/alertas` | A O V | itens CRÍTICOS; filtros `categoria`, `fornecedorId`; resumo `{ criticos, emAtencao, total }` |
|---|---|---|---|

## Usuários

| Método | Rota | Perfis | Descrição |
|---|---|---|---|
| GET | `/api/usuarios` | A | `busca` (nome, e-mail, perfil) + paginação |
| GET | `/api/usuarios/opcoes` | A O V | lista leve `{id, nome}` para o filtro "usuário" do histórico |
| POST | `/api/usuarios` | A | cria (senha obrigatória) |
| PUT | `/api/usuarios/{id}` | A | edita (senha opcional) |
| PATCH | `/api/usuarios/{id}/status` | A | `{ status }` — ativa/inativa (não a si mesmo nem o último admin) |
| DELETE | `/api/usuarios/{id}` | A | exclui ou inativa (RN04/RN05) |

## Relatórios

| Método | Rota | Perfis | Descrição |
|---|---|---|---|
| GET | `/api/relatorios/estoque` | A O V | filtro `categoria`; resumo + linhas |
| GET | `/api/relatorios/abaixo-minimo` | A O V | filtro `categoria`; resumo + linhas com déficit |
| GET | `/api/relatorios/movimentacoes` | A O V | filtros `tipo` (opcional: ENTRADA/SAIDA), `dataInicio`, `dataFim`; resumo + linhas |

Cada relatório retorna `{ resumo: [{ rotulo, valor }], linhas: [...] }`, que alimenta os 3 cards e a tabela da tela, igual ao protótipo.
