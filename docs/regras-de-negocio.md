# Regras de negócio

Todas as regras abaixo são **obrigatórias** e devem ser aplicadas **no backend**. O frontend pode repetir validações para melhorar a experiência, mas a decisão final é sempre do servidor.

## RN01 — Saldo só muda por movimentação

- A quantidade de um item **só** é alterada por uma movimentação (ENTRADA ou SAÍDA).
- No **cadastro** de item, o campo "Quantidade inicial" é opcional. Se for maior que 0, o sistema cria automaticamente uma movimentação de ENTRADA com observação `"Saldo inicial"`, registrada no usuário que fez o cadastro.
- Na **edição** de item, o campo quantidade aparece **somente leitura** (com um link "Registrar movimentação"). O backend ignora/rejeita alteração de quantidade no `PUT` de item.

> Motivo: no protótipo, editar o item alterava a quantidade direto, sem histórico. Isso quebra a rastreabilidade (RF05).

## RN02 — Registro de movimentação

- Operação **transacional**, com **lock pessimista** no item (`@Lock(PESSIMISTIC_WRITE)`), para evitar que duas movimentações simultâneas leiam o mesmo saldo.
- O servidor calcula `saldoAntes` (quantidade atual) e `saldoDepois`:
  - ENTRADA: `saldoDepois = saldoAntes + quantidade`
  - SAÍDA: `saldoDepois = saldoAntes - quantidade`
- `quantidade` deve ser inteiro **> 0**.
- SAÍDA com quantidade maior que o saldo → **HTTP 422** com mensagem `"Saldo insuficiente. Disponível: X"`. O saldo **nunca** fica negativo.
- O **usuário responsável é sempre o usuário autenticado**, extraído do JWT. O cliente não envia `usuarioId`.
- Movimentações não podem ser editadas nem excluídas (histórico imutável). Correção se faz com uma movimentação inversa.
- Não é permitido movimentar item inativo.

## RN03 — Situação do item (cálculo único)

Implemente a regra **em um único lugar** no backend (ex.: `SituacaoService` ou método de domínio) e use em todo o sistema:

| Situação | Condição | É alerta? |
|---|---|---|
| **CRÍTICO** | `quantidade <= estoqueMinimo` | **Sim** — "Crítico" |
| **BAIXO** | `estoqueMinimo < quantidade <= estoqueMinimo × 1,5` | **Sim** — "Em atenção" |
| **NORMAL** | `quantidade > estoqueMinimo × 1,5` | Não |

- **Alerta = CRÍTICO + BAIXO** (`quantidade × 2 <= estoqueMinimo × 3`). Regra única em `Situacao.java` (memória e filtro no banco) e espelhada em `frontend/src/data/mock.ts`.
- O badge do menu, o botão de alertas no cabeçalho, o card "Alertas Ativos" do dashboard, a tela de Alertas e a API (`/api/alertas`, `/api/alertas/resumo`) mostram **os mesmos números**, calculados por `COUNT` no banco (independem de paginação).
- Na tela de Alertas, os itens BAIXO aparecem com a situação **"Em atenção"** (sem déficit, pois estão acima do mínimo). O filtro de situação tem sempre as opções *Todas*, *Crítico* e *Em atenção*.
- O relatório **"Abaixo do Mínimo"** lista apenas os itens CRÍTICOS (no mínimo ou abaixo) e informa a quantidade "Em atenção" no resumo.
- Se `estoqueMinimo = 0`, o item só fica CRÍTICO com quantidade 0.

## RN04 — Exclusões

- **Fornecedor** com itens vinculados (ativos ou inativos) **não pode ser excluído** → HTTP 409: `"Não é possível excluir: fornecedor possui N item(ns) vinculado(s)."`
- **Item** sem movimentações pode ser excluído de fato. **Item com movimentações** é **inativado** (soft delete, `ativo = false`): some das listagens, alertas e seletores, mas o histórico e os relatórios de movimentação continuam mostrando o nome e o código dele.
- **Usuário** com movimentações registradas é **inativado** em vez de excluído (para preservar o histórico). Sem movimentações, pode ser excluído.
- Toda exclusão/inativação pede **confirmação** no frontend (modal já existente no protótipo).

> Motivo: no protótipo, excluir um fornecedor deixava os itens dele com fornecedor "—".

## RN05 — Usuários e autenticação

- Login por e-mail + senha. Senha armazenada com **BCrypt**.
- Usuário **INATIVO** não consegue logar (mensagem genérica: `"Usuário ou senha inválidos."`).
- O administrador **não pode excluir nem inativar a si mesmo**, nem remover o próprio perfil de administrador.
- Deve existir sempre pelo menos **um administrador ativo**.
- Formulário de usuário: campo **senha** obrigatório no cadastro (mínimo 8 caracteres) e opcional na edição (em branco = mantém a atual).
- O cabeçalho e a sidebar mostram o **usuário logado de verdade** (nome, iniciais e perfil). No protótipo estava fixo "Admin Sistema".
- "Sair" apaga o token e volta ao login. Token expirado → redireciona ao login com mensagem.

## RN06 — Datas e fuso horário

- Fuso do sistema: **America/Sao_Paulo**. Configure no backend (`spring.jackson.time-zone`, `hibernate.jdbc.time_zone`). As datas são gravadas como `TIMESTAMP` sem fuso, já no horário de São Paulo, e trafegam sem offset (`2026-12-02T00:46:00`); o frontend as trata como texto (sem `new Date()`/`toISOString()`) e exibe em `dd/MM/yyyy HH:mm`.
- O campo "Data e Hora" da nova movimentação começa com a **hora atual de São Paulo** (independe do fuso do navegador).
- Intervalo permitido: de `app.movimentacoes.data-minima` (variável `MOVIMENTACAO_DATA_MINIMA`, padrão `2026-12-01T00:00:00`, início da operação) até o momento atual, com tolerância de 1 minuto para diferença de relógio. Exposto em `GET /api/movimentacoes/limites`. Data inválida/inexistente, anterior ao mínimo ou futura → HTTP 400 no campo `dataHora`, sem alterar o saldo.

## RN07 — Validações de cadastro

- **Item:** código obrigatório e **único** (normalizar para maiúsculas), nome obrigatório, categoria obrigatória, tipo obrigatório (Material/Produto/Insumo), fornecedor obrigatório, estoque mínimo inteiro ≥ 0.
- **Fornecedor:** nome obrigatório; e-mail com formato válido quando informado; UF com 2 letras.
  - **CNPJ** obrigatório e **único**: 14 posições (18 caracteres com máscara), numérico ou **alfanumérico** (IN RFB nº 2.229/2024: 12 primeiras posições A–Z/0–9, DV numérico; cada caractere vale ASCII − 48, pesos 2–9, módulo 11). Armazenado sem máscara, em maiúsculas. Registros antigos com CNPJ não alterado continuam editáveis.
  - **Contato** (opcional): nome do responsável, até 100 caracteres, espaços extras removidos, precisa ter ao menos uma letra. Valor antigo não alterado é mantido.
  - **Telefone** (opcional): fixo com 10 dígitos ou celular com 11 (com DDD válido), aceita máscara e prefixo +55; armazenado só com os dígitos nacionais. Telefone válido gera o link `https://wa.me/55DDDNUMERO` na lista de fornecedores.
- **Usuário:** nome obrigatório, e-mail obrigatório, válido e **único**, perfil obrigatório.
- Erros de validação retornam HTTP 400 com o mapa `campos` para o frontend mostrar embaixo de cada input (como o protótipo já faz).

## RN08 — Consultas, filtros e paginação

Filtros e paginação são feitos **no servidor** (parâmetros `page`, `size`, `sort`):

- **Estoque:** busca textual (código, nome, categoria, nome do fornecedor), categoria, fornecedor, situação.
- **Movimentações / Histórico:** busca por item/código, tipo, período (data inicial e final), usuário.
- **Alertas:** categoria, fornecedor e situação (Crítico / Em atenção).
- **Relatórios:** cada relatório respeita seus filtros. No protótipo, o relatório "Abaixo do Mínimo" ignorava o filtro de categoria; isso deve ser corrigido.

## RN09 — Dashboard

Um endpoint próprio retorna:
- total de itens ativos; itens com saldo > 0; quantidade de alertas;
- número de entradas e de saídas nos últimos 7 dias;
- série diária dos últimos 7 dias (entradas × saídas) para o gráfico;
- distribuição por situação (NORMAL/BAIXO/CRÍTICO com contagem e %);
- até 5 alertas mais graves (menor razão quantidade/mínimo) e as 5 movimentações mais recentes.

## RN10 — Categorias

Categorias fixas (enum ou tabela de domínio com seed): Chapa, Tubulação, Soldagem, Abrasivos, Fixação, Perfil, Lubrificação, Outros. **Não** criar tela de cadastro de categorias (não está nos requisitos).

## RN11 — Ordenação manual da tela Estoque

Os recursos "arrastar para reordenar" e "fixar item no topo" do protótipo **não estão nos requisitos**. Mantenha-os **apenas no frontend**, salvos em `localStorage` por usuário, sem endpoint nem tabela no backend.
