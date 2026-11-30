# Requisitos — Sistema de Gestão de Estoque · DDA Metalúrgica

> Documento original usado para gerar o protótipo no Figma. É a **fonte da verdade do escopo**.
> Onde ele fala em "protótipo", leia "sistema". Regras complementares estão em `regras-de-negocio.md`.

## Contexto do projeto

A DDA Metalúrgica atualmente realiza o controle de estoque por meio de planilhas atualizadas manualmente.

O novo sistema deve centralizar e automatizar o gerenciamento do estoque, permitindo controlar materiais, produtos e insumos, registrar entradas e saídas, acompanhar saldos, controlar estoque mínimo, manter histórico das movimentações e fornecer relatórios e indicadores.

O foco principal do projeto é simplicidade, facilidade de uso, rastreabilidade das movimentações e rápida visualização da situação atual do estoque.

**IMPORTANTE:** Não transforme o sistema em um ERP completo. Desenvolva somente funcionalidades relacionadas aos requisitos apresentados abaixo.

## Estrutura geral

Aplicação administrativa web com:

- Menu lateral fixo;
- Cabeçalho superior;
- Área principal de conteúdo;
- Breadcrumb nas páginas internas;
- Busca;
- Filtros;
- Paginação nas tabelas;
- Modais para ações importantes;
- Feedback visual de sucesso ou erro;
- Confirmação antes de ações destrutivas;
- Layout responsivo para computador, tablet e celular.

Menu lateral: Dashboard · Estoque · Movimentações · Alertas · Fornecedores · Usuários · Relatórios · Sair

## 1. Login

Campos: usuário ou e-mail, senha, botão "Entrar".
O sistema deve exigir autenticação para acesso.
Interface simples, profissional e apropriada para ambiente industrial.

## 2. Dashboard / Painel inicial

Visão geral da situação do estoque. Cards com indicadores:

- Total de itens cadastrados
- Total de itens disponíveis
- Itens abaixo do estoque mínimo
- Entradas recentes
- Saídas recentes

Área de "Alertas de estoque" com itens cuja quantidade atingiu ou ficou abaixo do estoque mínimo.

Movimentações recentes com: item, tipo de movimentação, entrada ou saída, quantidade, data, usuário responsável.

Gráficos e indicadores que auxiliem o planejamento de compras e a tomada de decisões. O dashboard deve facilitar a identificação imediata de itens críticos.

## 3. Estoque / Itens

Tela principal de consulta de estoque. Pesquisa por: código, nome, categoria, fornecedor.

Tabela com: código, nome/descrição, categoria, fornecedor, quantidade disponível, estoque mínimo, situação, ações.

Situação com estados visuais: **NORMAL**, **BAIXO**, **CRÍTICO**.
Quando a quantidade disponível for menor ou igual ao estoque mínimo, destacar visualmente o item.

Botão "+ Novo item".

## 4. Cadastro de item

Formulário para cadastro e edição de materiais, produtos e insumos.

Campos: código, nome, descrição, categoria, tipo de item, fornecedor, quantidade, estoque mínimo.

Permitir cadastrar, editar e excluir. Exibir confirmação antes da exclusão. Formulários simples e fáceis de preencher.

## 5. Fornecedores

Tela de gerenciamento de fornecedores, com tabela das informações principais.
Permitir cadastrar, editar, excluir e consultar. Botão "+ Novo fornecedor". Formulário no mesmo padrão visual do sistema.

## 6. Movimentações de estoque

Dois tipos: **ENTRADA** e **SAÍDA**. Botão "+ Nova movimentação" abre formulário com: item, tipo, quantidade, data, usuário responsável.

Destacar claramente a seleção Entrada ou Saída.
Após uma movimentação, o saldo disponível do item deve ser atualizado automaticamente.

Exemplo: saldo atual 100 → saída de 20 → novo saldo 80.
O usuário deve visualizar claramente o saldo antes e depois da operação.

## 7. Histórico de movimentações

Tabela com: data, item, código, tipo da operação, quantidade, usuário responsável, saldo após movimentação.
Filtros por: item, tipo, data, usuário.
Diferenciar visualmente entrada e saída.
Deve permitir rastrear quem realizou cada movimentação e quando.

## 8. Alertas de estoque mínimo

O sistema deve gerar alerta automaticamente sempre que: **quantidade disponível <= estoque mínimo**.

Mostrar: código, item, quantidade atual, estoque mínimo, fornecedor, situação.
Indicadores visuais para itens que precisam de reposição.
Filtros por: categoria, fornecedor, situação.
Prioridade: o responsável identificar rapidamente o que precisa ser comprado ou reposto.

## 9. Usuários

Permitir cadastrar, editar, excluir e definir perfil de acesso.
Listagem com: nome, usuário/e-mail, perfil, status, ações.
O sistema deve restringir funcionalidades de acordo com o perfil de acesso.
Não criar regras adicionais não especificadas para os perfis.

## 10. Relatórios

Objetivo: auxiliar planejamento de compras, reposição de estoque, planejamento da produção e análise das movimentações.

Relatórios: entradas, saídas, movimentações, estoque atual, itens abaixo do estoque mínimo.
Filtros relevantes. Visualização em tabela e indicadores resumidos. Claros e objetivos.

## Requisitos funcionais obrigatórios

- **RF01 – Cadastro de itens e fornecedores:** cadastro, edição e exclusão de materiais, produtos, insumos, fornecedores e usuários. Armazenar código, descrição, categoria e demais informações relevantes.
- **RF02 – Registro de entradas e saídas:** o saldo do estoque deve ser atualizado automaticamente após cada movimentação.
- **RF03 – Consulta de estoque:** por código, nome, categoria e fornecedor. Mostrar quantidade disponível de cada item.
- **RF04 – Alertas de estoque mínimo:** configurar estoque mínimo por item; emitir alertas quando quantidade atual <= estoque mínimo.
- **RF05 – Histórico e relatórios:** registrar histórico de todas as movimentações (usuário, data, tipo da operação) e disponibilizar relatórios e indicadores.

## Requisitos não funcionais

- **RNF01 – Usabilidade:** simples, intuitiva, fácil para usuários com pouca experiência em tecnologia. Textos claros, botões identificáveis, hierarquia visual consistente.
- **RNF02 – Desempenho:** a interface deve transmitir agilidade. Loading/skeleton só quando necessário.
- **RNF03 – Segurança e controle de acesso:** autenticação obrigatória; funcionalidades restringidas pelo perfil do usuário.
- **RNF04 – Confiabilidade:** sempre mostrar claramente quantidade atual, quantidade movimentada e resultado da movimentação. Confirmações para operações importantes.
- **RNF05 – Portabilidade:** responsivo para desktop, tablet e smartphone; funcionar em diferentes navegadores.

## Fluxos principais

1. Login → Dashboard → Estoque → Pesquisar item → Visualizar item
2. Estoque → Novo item → Preencher cadastro → Salvar → Visualizar item cadastrado
3. Movimentações → Nova movimentação → Selecionar item → Entrada ou Saída → Quantidade → Confirmar → Saldo atualizado
4. Dashboard → Alerta de estoque mínimo → Abrir item → Ver quantidade atual e estoque mínimo
5. Movimentações → Histórico → Filtrar → Ver usuário, data e operação
6. Relatórios → Selecionar relatório → Aplicar filtros → Visualizar

## Estados que devem existir nas telas

Tabela com dados · busca realizada · nenhum resultado encontrado · item abaixo do estoque mínimo · modal de confirmação · mensagem de sucesso · mensagem de erro.
