# Roteiro de testes e critério de pronto

## Critério de pronto (todos obrigatórios)

- [ ] `docker compose up -d`, backend e frontend sobem sem erro seguindo o README.
- [ ] `mvn test` passa 100%.
- [ ] `npm run build` conclui sem erros de TypeScript.
- [ ] O visual de cada tela confere com o protótipo (comparar lado a lado).
- [ ] Todos os itens abaixo passam.

## Autenticação e perfis

1. Login com senha errada → "Usuário ou senha inválidos."
2. Login com a usuária inativa (Carla Rocha) → bloqueado com a mesma mensagem.
3. Login como **Administrador** → todos os menus e botões visíveis.
4. Login como **Operador** → sem menu Usuários; sem "+ Novo Item", "Editar"/"Excluir" de item e fornecedor; consegue registrar movimentação.
5. Login como **Visualizador** → só consulta; sem "+ Nova Movimentação", "Mover" e "Repor".
6. Chamar `POST /api/itens` com token de Operador → **403**.
7. Acessar `/usuarios` pela URL como Operador → redireciona ao Dashboard com aviso.
8. Sidebar mostra o nome e o perfil de quem está logado. "Sair" volta ao login; o botão Voltar do navegador não reabre o sistema.

## Fluxo 1: Consulta

9. Dashboard → Estoque → buscar "eletrodo" → aparecem só os eletrodos → abrir detalhe → mostra disponível, mínimo e margem.
10. Buscar algo inexistente → estado "nenhum resultado encontrado".

## Fluxo 2: Cadastro de item

11. Novo item com código já existente → erro no campo código.
12. Novo item com quantidade inicial 50 → item criado com saldo 50 **e** uma ENTRADA "Saldo inicial" no histórico.
13. Editar item → campo quantidade está bloqueado.

## Fluxo 3: Movimentação (RF02)

14. Item com saldo 100 → SAÍDA de 20 → prévia mostra 100 → 80 → confirmar → toast "Saída registrada com sucesso! Novo saldo: 80" → tabela mostra 80.
15. SAÍDA maior que o saldo → "Saldo insuficiente. Disponível: X" e nada é gravado.
16. Campo "Data e Hora" abre com a hora local atual (não 3h adiantada).
17. A movimentação aparece no histórico com o **usuário logado** e a hora correta.

## Fluxo 4: Alertas (RF04)

18. Fazer uma SAÍDA que deixe um item com quantidade = mínimo → item vira CRÍTICO e aparece em Alertas.
19. Badge do menu, botão do cabeçalho, card do dashboard e tela de Alertas mostram **o mesmo número**.
20. Dashboard → clicar em um alerta → abre o item com quantidade atual e mínimo.

## Fluxo 5: Histórico

21. Filtrar por tipo, por usuário e por período → resultados corretos, com paginação.

## Fluxo 6: Relatórios

22. Cada um dos 5 relatórios carrega cards de resumo e tabela coerentes.
23. Relatório "Abaixo do mínimo" com filtro de categoria → respeita o filtro.

## Exclusões

24. Excluir fornecedor com itens → bloqueado com mensagem clara.
25. Excluir item com movimentações → item some da lista, mas o histórico continua mostrando nome e código.
26. Admin tenta excluir a si mesmo → bloqueado.

## Responsividade (RNF05)

27. Em 375px (celular), 768px (tablet) e 1440px (desktop): menu lateral vira menu sobreposto no celular, tabelas rolam na horizontal sem quebrar, modais cabem na tela.
