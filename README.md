# Sistema de Gestão de Estoque — DDA Metalúrgica

Projeto Aplicado III — Análise e Desenvolvimento de Sistemas · Centro Universitário SENAI Santa Catarina.

Sistema web que substitui as planilhas de controle de estoque da DDA Metalúrgica: cadastro de itens, fornecedores e usuários, registro de entradas e saídas com saldo automático, alertas de estoque mínimo, histórico rastreável e relatórios.

## Stack

| Camada | Tecnologias |
|---|---|
| Backend | Java 17 · Spring Boot 3.5 · Spring Web · Spring Data JPA · Bean Validation · Spring Security (JWT stateless + BCrypt) · Flyway · springdoc-openapi |
| Banco | MySQL 8 |
| Frontend | React 19 · Vite · TypeScript · Tailwind CSS v4 · React Router |
| Testes | JUnit 5 · Mockito · Spring Boot Test · H2 (modo MySQL) |

> O kit original previa Java 21 e MySQL via Docker. A equipe usa o JDK 17 já instalado e um MySQL 8 local (sem Docker), conforme decidido no início do projeto.

## Estrutura

```
backend/     API REST Spring Boot (controller → service → repository, DTOs)
frontend/    React migrado do protótipo
prototipo/   Código original do protótipo (referência visual, somente leitura)
docs/        Requisitos, regras de negócio, permissões, modelo de dados, endpoints, testes
scripts/     Iniciar/parar o MySQL local do projeto
```

## Pré-requisitos

- Java 17+ · Node 20+ · MySQL 8 instalado (não precisa estar rodando como serviço)

## Como rodar

1. **Variáveis de ambiente:** copie `.env.example` para `.env` e troque as senhas.
2. **Banco (MySQL 8 local do projeto, porta 3307, sem precisar de administrador):**
   ```powershell
   # primeira vez: inicializa a pasta de dados
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" --defaults-file=".mysql\my.ini" --initialize-insecure
   .\scripts\mysql-start.ps1
   # crie o banco e o usuário do .env (MYSQL_DATABASE / MYSQL_USER / MYSQL_PASSWORD)
   ```
   Antes, crie as pastas `.mysql/tmp` e copie `scripts/my.ini.example` para `.mysql/my.ini` (ajustando o caminho). Se preferir outro MySQL 8, basta ajustar `DB_URL` no `.env`.
3. **Backend:**
   ```bash
   cd backend
   ./mvnw spring-boot:run      # Windows: mvnw.cmd spring-boot:run
   ```
   O Flyway cria as tabelas e, no perfil `dev`, o seed carrega os dados do protótipo (movimentações deslocadas para os últimos 7 dias).
   Swagger: http://localhost:8080/swagger-ui.html
4. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev                 # http://localhost:5173
   ```

## Testes e build

```bash
cd backend && ./mvnw test        # 39 testes (unitários + integração com H2)
cd frontend && npm run build
```

## Usuários de teste (seed do perfil dev)

| Usuário | Perfil | Senha |
|---|---|---|
| admin@ddametalurgica.com.br | Administrador | `ADMIN_SENHA_INICIAL` do `.env` |
| joao.silva@ddametalurgica.com.br | Operador | `SEED_SENHA_PADRAO` do `.env` |
| maria.santos@ddametalurgica.com.br | Operador | `SEED_SENHA_PADRAO` |
| pedro.alves@ddametalurgica.com.br | Visualizador | `SEED_SENHA_PADRAO` |
| carla.rocha@ddametalurgica.com.br | Operador (**inativa** — login bloqueado) | `SEED_SENHA_PADRAO` |

## Perfis

- **Administrador:** acesso total.
- **Operador:** registra movimentações e consulta tudo (sem cadastros e sem a tela de Usuários).
- **Visualizador:** apenas consultas.

As permissões são aplicadas no backend (`@PreAuthorize`, HTTP 403) e no frontend (botões e menus ocultos).

## Principais regras de negócio

- O saldo do item só muda por movimentação; o saldo inicial do cadastro vira uma ENTRADA "Saldo inicial".
- Movimentação transacional com lock pessimista; saída maior que o saldo é recusada (`Saldo insuficiente. Disponível: X`); histórico imutável.
- Situação: **Crítico** (≤ mínimo, é alerta) · **Baixo** (≤ 1,5 × mínimo) · **Normal**.
- Fornecedor com itens não pode ser excluído; item/usuário com histórico é inativado em vez de excluído.
- Datas no fuso America/Sao_Paulo; movimentação não pode ter data futura.

Detalhes completos em [`docs/`](docs/).

## Datas e fuso

As datas são gravadas como `DATETIME` no horário de America/Sao_Paulo (backend e JVM configurados com esse fuso).
