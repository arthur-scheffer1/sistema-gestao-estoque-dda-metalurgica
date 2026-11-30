# Análise do protótipo (Figma)

Feita em 27/11/2026, com leitura do código-fonte e teste manual de todos os fluxos.
Arquivo de origem: Figma `KIfK9nrDCQrJUrcbObuN6k` ("Create Prototype").

## Stack e estrutura do protótipo

- React 19 + Vite 8 + TypeScript 5 + Tailwind CSS v4 (`@tailwindcss/vite`). Sem outras dependências.
- **Sem roteador:** a página atual é um `useState` em `src/context/AppContext.tsx` (`nav.page`).
- **Sem backend:** os dados vêm de `src/data/mock.ts` e ficam em memória (somem ao recarregar).
- Arquivos:
  - `src/App.tsx`, `src/main.tsx`
  - `src/types.ts`: tipos `Item`, `Fornecedor`, `Movimentacao`, `Usuario`, `Page`
  - `src/context/AppContext.tsx`: estado global, CRUD em memória, toasts, navegação
  - `src/data/mock.ts`: dados e `getItemSituacao()`
  - `src/components/ui.tsx`: Btn, Input, Select, Textarea, SearchBar, Modal, ConfirmDialog, Pagination, EmptyState, badges (Situação, Tipo, Perfil, Status), PageContainer, IndustrialMark
  - `src/components/Layout.tsx`: sidebar, header com breadcrumb, data e botão de alertas, menu mobile
  - `src/pages/`: Login, Dashboard, Estoque, Movimentacoes, Historico, Alertas, Fornecedores, Usuarios, Relatorios

## Identidade visual (preservar)

- Sidebar e login: grafite `#12151a` / superfície `#1c2026` / linhas `#374151`.
- Destaque: laranja `#ff5500` (hover `#e04b00`, ativo `#b33c00`).
- Área de conteúdo: `#f3f4f6` com grid sutil de 32px. Títulos `h1` com barra laranja de 4px à esquerda.
- Fontes: **Inter** (texto) e **JetBrains Mono** (códigos, números, datas).
- Bordas com raio máximo de 6px ("linguagem angular").
- Painéis com borda superior laranja de 3px (`.industrial-panel`).
- Cores de status: verde = normal/entrada/sucesso, amarelo = atenção, vermelho = crítico/saída/erro.
- Tabelas: cabeçalho cinza `#e5e7eb` em caixa alta, valores numéricos em mono e alinhados à direita.

## Telas

| Tela | O que tem |
|---|---|
| Login | Card central com logo, "Acesso seguro / Identificação do operador", usuário/e-mail, senha, botão "Entrar no sistema", erro inline |
| Dashboard | 5 cards (total, disponíveis, alertas, entradas 7d, saídas 7d), gráfico de barras de 7 dias, distribuição por situação, lista de alertas, movimentações recentes |
| Estoque | Busca + 3 filtros, chips de visão rápida (Todos/Críticos/Normais), tabela ordenável com arrastar/fixar, destaque vermelho para crítico, ações Mover/Editar/Excluir, modais de novo/editar/detalhes/excluir |
| Movimentações | Busca + filtro de tipo, tabela, botão "Ver histórico", modal "Nova movimentação" com seletor Entrada/Saída, prévia de saldo atual → novo saldo, validação de saldo insuficiente |
| Histórico | Tabela completa com filtros por item, tipo, data e usuário |
| Alertas | 3 cards de resumo, filtros (categoria, fornecedor, situação), tabela com déficit e botão "Repor" (abre nova entrada) |
| Fornecedores | Busca, tabela (nome, CNPJ, contato, e-mail, cidade/UF), modais de CRUD |
| Usuários | Busca, tabela com avatar de iniciais, badges de perfil e status, modal com texto explicando os perfis |
| Relatórios | 5 cartões de seleção, 3 cards de resumo, filtro (categoria ou data), tabela |

## O que funciona bem (manter)

- Validação de saldo insuficiente com mensagem `"Saldo insuficiente. Disponível: X"`.
- Prévia do saldo antes → depois, com cor (vermelho se negativo, âmbar se ≤ mínimo, verde se ok).
- Toasts de sucesso/erro, modal de confirmação em exclusões, estado vazio, paginação de 8 linhas.
- Layout responsivo: sidebar vira menu sobreposto abaixo de `lg`; colunas secundárias somem em telas menores.

## Bugs e lacunas encontrados (corrigir na versão real)

| # | Problema no protótipo | Como resolver | Regra |
|---|---|---|---|
| 1 | Login aceita **qualquer senha**; não há autenticação real | JWT + BCrypt | RN05 |
| 2 | Usuário logado é fixo ("Admin Sistema") na sidebar e na movimentação (`usuarioId: 'u1'`) | Usar o usuário autenticado | RN02, RN05 |
| 3 | Perfis aparecem na tela, mas **não restringem nada** | Matriz de permissões no back e no front | permissoes.md |
| 4 | Formulário de usuário **não tem senha** | Campo de senha | RN05 |
| 5 | Editar item **altera a quantidade direto**, sem movimentação | Quantidade somente leitura; saldo inicial vira ENTRADA | RN01 |
| 6 | Excluir fornecedor com itens deixa **itens órfãos** (fornecedor "—"); confirmado em teste | Bloquear com 409 | RN04 |
| 7 | Excluir item com histórico deixa o histórico com "—" | Soft delete | RN04 |
| 8 | Campo "Data e Hora" vem **3h adiantado** (usa UTC); confirmado em teste: 19:00 às 16:00 | Hora local | RN06 |
| 9 | Card "Baixo" da tela de Alertas fica **sempre 0** (BAIXO nunca é ≤ mínimo pela regra atual) | Card "Em atenção" | RN03 |
| 10 | Relatório "Abaixo do Mínimo" **ignora o filtro de categoria** | Aplicar o filtro | RN08 |
| 11 | Gráfico do dashboard aparece **vazio** porque o mock está em setembro | Seed com datas recentes | modelo-de-dados.md |
| 12 | Filtros e paginação no cliente sobre todos os dados | Filtros no servidor | RN08 |
| 13 | Navegação sem URL (F5 volta ao login, não dá para compartilhar link) | React Router | Requisito de navegação |
| 14 | Arrastar/fixar itens no Estoque não estão nos requisitos | Manter só no front (localStorage) | RN11 |

## Mapeamento de rotas sugerido (frontend)

| Página do protótipo (`Page`) | Rota |
|---|---|
| `login` | `/login` |
| `dashboard` | `/` |
| `estoque` / `item-detail` / `item-form` | `/estoque`, `/estoque/:id` (modal de detalhe pode continuar como modal, com a URL refletindo o item) |
| `movimentacoes` / `nova-movimentacao` | `/movimentacoes`, `/movimentacoes/nova?itemId=` |
| `historico` | `/movimentacoes/historico` |
| `alertas` | `/alertas` |
| `fornecedores` | `/fornecedores` |
| `usuarios` | `/usuarios` (só Administrador) |
| `relatorios` | `/relatorios?tipo=` |

Breadcrumb continua igual ao protótipo (pai / página atual).
