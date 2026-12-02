# Sistema de Gestão de Estoque — DDA Metalúrgica

Projeto Aplicado III — Análise e Desenvolvimento de Sistemas · Centro Universitário SENAI Santa Catarina.

API REST + frontend web que substituem as planilhas de controle de estoque da DDA Metalúrgica: cadastro de itens, fornecedores e usuários, registro de entradas e saídas com saldo automático, alertas de estoque mínimo, histórico rastreável e relatórios.

## Stack

| Camada | Tecnologias |
|---|---|
| Backend (API) | Java 17 · Spring Boot 3.5 · Spring Web · Spring Data JPA · Bean Validation · Spring Security (JWT stateless + BCrypt) · Flyway · springdoc-openapi |
| Banco | **PostgreSQL 17** |
| Frontend | React 19 · Vite · TypeScript · Tailwind CSS v4 · React Router |
| Testes | JUnit 5 · Mockito · Spring Boot Test · H2 (modo PostgreSQL) |

## Estrutura

```
backend/        API Spring Boot (pom.xml)
  controller/   comunicação HTTP (só recebe, valida e delega)
  service/      regras de negócio
  repository/   acesso a dados (Spring Data JPA)
  domain/       entidades JPA e enums
  dto/          objetos de entrada e saída da API
  mapper/       conversão entidade → DTO
  exception/    erros padronizados { status, erro, mensagem, campos }
  config/       segurança (JWT), CORS, OpenAPI
  resources/db/migration/   migrations Flyway (V1__schema.sql)
frontend/       React migrado do protótipo
openapi.yaml    documentação técnica da API (OpenAPI 3)
docs/           requisitos, regras de negócio, permissões, modelo de dados, evidências de teste
scripts/        iniciar/parar o PostgreSQL local
```

## Documentação da API

- **[`openapi.yaml`](openapi.yaml)**: todos os endpoints com métodos, parâmetros, corpos, respostas (200/201/400/401/403/404/409/422), schemas e autenticação. Pode ser aberto em https://editor.swagger.io.
- Com a API rodando, também há o Swagger UI em http://localhost:8080/swagger-ui.html.

### Principais endpoints

| Recurso | Endpoints |
|---|---|
| Autenticação | `POST /api/auth/login` (público) · `GET /api/auth/me` |
| Itens | `GET/POST /api/itens` · `GET/PUT/DELETE /api/itens/{id}` · `PATCH /api/itens/{id}/estoque-minimo` · `GET /api/itens/opcoes` · `GET /api/categorias` |
| Fornecedores | `GET/POST /api/fornecedores` · `GET/PUT/DELETE /api/fornecedores/{id}` · `GET /api/fornecedores/opcoes` |
| Movimentações | `GET/POST /api/movimentacoes` (histórico imutável: sem PUT/DELETE) · `GET /api/movimentacoes/limites` · `GET /api/movimentacoes/totais` |
| Usuários | `GET/POST /api/usuarios` · `PUT/DELETE /api/usuarios/{id}` · `PATCH /api/usuarios/{id}/status` · `GET /api/usuarios/opcoes` |
| Painel | `GET /api/dashboard` · `GET /api/alertas` · `GET /api/alertas/resumo` · `GET /api/relatorios/{estoque,abaixo-minimo,movimentacoes}` |

## Pré-requisitos

- Java 17+ · Node 20+ · PostgreSQL 17 (instalado ou portátil)

## Como rodar

1. **Variáveis de ambiente:** copie `.env.example` para `.env` e defina suas senhas. O `.env` não vai para o GitHub.
2. **Banco:** crie o usuário e o banco definidos no `.env`:
   ```sql
   CREATE USER dda WITH PASSWORD 'sua-senha';
   CREATE DATABASE dda_estoque OWNER dda;
   ```
   As **tabelas são criadas automaticamente pelo Flyway** na primeira execução. Não é preciso criar nada à mão.
   > Sem PostgreSQL instalado? Use os binários portáteis oficiais (`postgresql-17.x-windows-x64-binaries.zip`), rode `initdb -D .pgdata -U postgres` na raiz do projeto e use `scripts/pg-start.ps1` / `scripts/pg-stop.ps1`.
3. **Backend:**
   ```bash
   cd backend
   ./mvnw spring-boot:run      # Windows: mvnw.cmd spring-boot:run
   ```
   No perfil `dev`, o seed carrega os dados de exemplo (5 fornecedores, 12 itens, 5 usuários, 12 movimentações).
4. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev                 # http://localhost:5173
   ```

## Testes

```bash
cd backend && ./mvnw test        # 89 testes (unitários + integração)
cd frontend && npm test          # 24 testes (node --test; requer Node 22.18+)
cd frontend && npm run typecheck && npm run build
```

O roteiro completo de testes ([`docs/roteiro-de-testes.md`](docs/roteiro-de-testes.md)) foi executado: os 27 itens passaram. As capturas de tela estão em [`docs/evidencias/`](docs/evidencias/).

## Segurança

- Senhas armazenadas com **BCrypt**. Login devolve um **JWT** assinado com HMAC-SHA256 (segredo em `JWT_SECRET`).
- Público: apenas `POST /api/auth/login` e a documentação. Todo o resto exige `Authorization: Bearer <token>`.
- Controle de acesso por perfil com `@PreAuthorize`:

| Funcionalidade | Administrador | Operador | Visualizador |
|---|:-:|:-:|:-:|
| Consultas (estoque, movimentações, alertas, fornecedores, relatórios) | ✅ | ✅ | ✅ |
| Registrar movimentação | ✅ | ✅ | ❌ |
| Cadastrar/editar/excluir itens e fornecedores | ✅ | ❌ | ❌ |
| Gerenciar usuários | ✅ | ❌ | ❌ |

- Respostas: **401** sem token, token inválido ou expirado · **403** perfil sem permissão (`"Você não tem permissão para esta ação."`).
- Usuário inativo não consegue logar (mesma mensagem genérica de credencial inválida).

## Usuários de teste (seed do perfil dev)

| Usuário | Perfil | Senha |
|---|---|---|
| admin@ddametalurgica.com.br | Administrador | valor de `ADMIN_SENHA_INICIAL` no `.env` |
| joao.silva@ddametalurgica.com.br | Operador | valor de `SEED_SENHA_PADRAO` |
| maria.santos@ddametalurgica.com.br | Operador | valor de `SEED_SENHA_PADRAO` |
| pedro.alves@ddametalurgica.com.br | Visualizador | valor de `SEED_SENHA_PADRAO` |
| carla.rocha@ddametalurgica.com.br | Operador (**inativa**: login bloqueado) | valor de `SEED_SENHA_PADRAO` |

## Principais regras de negócio

- O saldo do item só muda por movimentação. O saldo inicial do cadastro vira uma ENTRADA "Saldo inicial".
- Movimentação transacional com lock pessimista. Uma saída maior que o saldo é recusada com **422** (`Saldo insuficiente. Disponível: X`).
- Situação: **Crítico** (≤ mínimo) · **Baixo** (≤ 1,5 × mínimo, exibido como "Em atenção" nos Alertas) · **Normal**. Alertas = Crítico + Em atenção, contados no banco.
- Fornecedor com itens não pode ser excluído (**409**). Item ou usuário com histórico é inativado em vez de excluído.
- Datas no fuso America/Sao_Paulo. A data da movimentação deve estar entre `MOVIMENTACAO_DATA_MINIMA` (padrão 01/12/2026 00:00) e o momento atual.
- Fornecedor: CNPJ numérico ou alfanumérico com dígitos verificadores, telefone fixo/celular com DDD e link de WhatsApp.

Detalhes em [`docs/`](docs/). O modelo relacional está em [`docs/modelo-relacional.svg`](docs/modelo-relacional.svg).
