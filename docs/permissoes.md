# Perfis e permissões

O protótipo define **3 perfis**. Aplique as permissões em **duas camadas**:

1. **Backend (obrigatório):** `@PreAuthorize` nos endpoints. Uma tentativa proibida retorna **HTTP 403** com mensagem `"Você não tem permissão para esta ação."`
2. **Frontend:** esconda ou desabilite botões e itens de menu que o perfil não pode usar, e proteja as rotas (rota proibida → redireciona ao Dashboard com toast de erro).

Não crie regras de perfil além destas.

## Descrição dos perfis (texto que já aparece no protótipo)

- **Administrador**: acesso total ao sistema
- **Operador**: registra movimentações e consulta o estoque
- **Visualizador**: apenas consultas, sem alterações

## Matriz

| Funcionalidade | Administrador | Operador | Visualizador |
|---|:---:|:---:|:---:|
| Login / sair / ver o próprio perfil | ✅ | ✅ | ✅ |
| Dashboard | ✅ | ✅ | ✅ |
| Consultar estoque e detalhes do item | ✅ | ✅ | ✅ |
| Cadastrar / editar / excluir item | ✅ | ❌ | ❌ |
| Registrar movimentação (entrada/saída) | ✅ | ✅ | ❌ |
| Consultar movimentações e histórico | ✅ | ✅ | ✅ |
| Consultar alertas | ✅ | ✅ | ✅ |
| Consultar fornecedores | ✅ | ✅ | ✅ |
| Cadastrar / editar / excluir fornecedor | ✅ | ❌ | ❌ |
| Tela de Usuários (listar, cadastrar, editar, excluir) | ✅ | ❌ (menu oculto) | ❌ (menu oculto) |
| Relatórios | ✅ | ✅ | ✅ |

## Efeitos na interface

- **Operador:** some "+ Novo Item", "Editar" e "Excluir" na tela Estoque (fica "Mover"); some "+ Novo Fornecedor", "Editar" e "Excluir" em Fornecedores; o item "Usuários" some do menu.
- **Visualizador:** igual ao Operador e, além disso, some "+ Nova Movimentação", o botão "Mover" do Estoque, o botão "Nova Movimentação" do modal de detalhes e o botão "Repor" da tela de Alertas.

## Implementação sugerida

- Roles do Spring Security: `ROLE_ADMINISTRADOR`, `ROLE_OPERADOR`, `ROLE_VISUALIZADOR`.
- O JWT carrega `sub` (id), `email`, `nome` e `perfil`. O frontend lê o perfil por um endpoint `GET /api/auth/me`, não decodificando o token na mão.
- No frontend, crie um helper único, por exemplo `pode(acao)` / `usePermissao()`, com a matriz acima. Nada de checar o perfil espalhado pelo código.

