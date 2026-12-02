package com.ddametalurgica.estoque;

import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.Usuario;
import com.ddametalurgica.estoque.repository.ItemRepository;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import com.ddametalurgica.estoque.repository.UsuarioRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Testes de integração (H2 + seed do mock). Cada teste é desfeito ao final (@Transactional). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ApiIntegracaoTest {

    private static final String ADMIN = "admin@ddametalurgica.com.br";
    private static final String OPERADOR = "joao.silva@ddametalurgica.com.br";
    private static final String VISUALIZADOR = "pedro.alves@ddametalurgica.com.br";
    private static final String SENHA_ADMIN = "admin12345";
    private static final String SENHA_PADRAO = "senha12345";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired ItemRepository itemRepository;
    @Autowired UsuarioRepository usuarioRepository;
    @Autowired MovimentacaoRepository movimentacaoRepository;

    private String token(String email, String senha) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email, "senha", senha))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }

    private Item itemPorCodigo(String codigo) {
        return itemRepository.findAll().stream().filter(i -> i.getCodigo().equals(codigo)).findFirst().orElseThrow();
    }

    // ─── Autenticação ────────────────────────────────────────────

    @Test
    @DisplayName("login ok devolve token e usuário; /me devolve o usuário logado")
    void loginOk() throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", ADMIN, "senha", SENHA_ADMIN))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario.nome").value("Admin Sistema"))
                .andExpect(jsonPath("$.usuario.perfil").value("Administrador"))
                .andReturn().getResponse().getContentAsString();
        String token = json.readTree(body).get("token").asText();
        assertThat(token).isNotBlank();

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(ADMIN));
    }

    @Test
    @DisplayName("senha errada → 401 'Usuário ou senha inválidos.'")
    void loginSenhaErrada() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", ADMIN, "senha", "errada123"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Usuário ou senha inválidos."));
    }

    @Test
    @DisplayName("usuária inativa (Carla Rocha) → 401 com a mesma mensagem")
    void loginInativo() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", "carla.rocha@ddametalurgica.com.br", "senha", SENHA_PADRAO))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.mensagem").value("Usuário ou senha inválidos."));
    }

    @Test
    @DisplayName("sem token → 401 em JSON")
    void semToken() throws Exception {
        mvc.perform(get("/api/itens"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").exists());
    }

    // ─── Permissões ──────────────────────────────────────────────

    @Test
    @DisplayName("POST /api/itens com token de Operador → 403")
    void operadorNaoCriaItem() throws Exception {
        String token = token(OPERADOR, SENHA_PADRAO);
        mvc.perform(post("/api/itens").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("codigo", "X-1", "nome", "Teste", "categoria", "Outros",
                                "tipo", "Material", "fornecedorId", 1, "estoqueMinimo", 0))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.mensagem").value("Você não tem permissão para esta ação."));
    }

    @Test
    @DisplayName("Operador não acessa a listagem de usuários → 403")
    void operadorNaoListaUsuarios() throws Exception {
        mvc.perform(get("/api/usuarios").header("Authorization", "Bearer " + token(OPERADOR, SENHA_PADRAO)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Visualizador não registra movimentação → 403")
    void visualizadorNaoMovimenta() throws Exception {
        Item item = itemPorCodigo("ACO-304-2MM");
        mvc.perform(post("/api/movimentacoes").header("Authorization", "Bearer " + token(VISUALIZADOR, SENHA_PADRAO))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("itemId", item.getId(), "tipo", "Entrada", "quantidade", 1))))
                .andExpect(status().isForbidden());
    }

    // ─── Movimentação ────────────────────────────────────────────

    @Test
    @DisplayName("POST de movimentação atualiza o saldo e registra o usuário logado")
    void movimentacaoAtualizaSaldo() throws Exception {
        Item item = itemPorCodigo("ACO-304-2MM"); // saldo 48 no seed
        String token = token(OPERADOR, SENHA_PADRAO);

        mvc.perform(post("/api/movimentacoes").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("itemId", item.getId(), "tipo", "Saída", "quantidade", 8))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.saldoAntes").value(48))
                .andExpect(jsonPath("$.saldoDepois").value(40))
                .andExpect(jsonPath("$.tipo").value("Saída"))
                .andExpect(jsonPath("$.usuarioNome").value("João Silva"));

        mvc.perform(get("/api/itens/" + item.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantidade").value(40));
    }

    @Test
    @DisplayName("SAÍDA maior que o saldo → 422 e saldo não muda")
    void saldoInsuficiente() throws Exception {
        Item item = itemPorCodigo("DISC-CORTE-7"); // saldo 2
        String token = token(OPERADOR, SENHA_PADRAO);

        mvc.perform(post("/api/movimentacoes").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("itemId", item.getId(), "tipo", "SAIDA", "quantidade", 3))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.mensagem").value("Saldo insuficiente. Disponível: 2"))
                .andExpect(jsonPath("$.campos.quantidade").value("Saldo insuficiente. Disponível: 2"));

        assertThat(itemRepository.findById(item.getId()).orElseThrow().getQuantidade()).isEqualTo(2);
    }

    // ─── Item / Fornecedor / Usuário ─────────────────────────────

    @Test
    @DisplayName("novo item com quantidade inicial gera ENTRADA 'Saldo inicial'")
    void saldoInicialViraEntrada() throws Exception {
        String token = token(ADMIN, SENHA_ADMIN);
        Long fornecedorId = itemPorCodigo("ACO-304-2MM").getFornecedor().getId();

        String body = mvc.perform(post("/api/itens").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("codigo", "chapa-teste", "nome", "Chapa Teste",
                                "categoria", "Chapa", "tipo", "Material", "fornecedorId", fornecedorId,
                                "estoqueMinimo", 10, "quantidadeInicial", 50))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value("CHAPA-TESTE"))
                .andExpect(jsonPath("$.quantidade").value(50))
                .andReturn().getResponse().getContentAsString();
        long id = json.readTree(body).get("id").asLong();

        mvc.perform(get("/api/movimentacoes").param("itemId", String.valueOf(id)).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElementos").value(1))
                .andExpect(jsonPath("$.conteudo[0].observacao").value("Saldo inicial"))
                .andExpect(jsonPath("$.conteudo[0].tipo").value("Entrada"));
    }

    @Test
    @DisplayName("código de item duplicado → 400 com erro no campo código")
    void codigoDuplicado() throws Exception {
        String token = token(ADMIN, SENHA_ADMIN);
        Long fornecedorId = itemPorCodigo("ACO-304-2MM").getFornecedor().getId();
        mvc.perform(post("/api/itens").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("codigo", "aco-304-2mm", "nome", "Duplicado",
                                "categoria", "Chapa", "tipo", "Material", "fornecedorId", fornecedorId, "estoqueMinimo", 1))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.codigo").value("Já existe um item com este código."));
    }

    @Test
    @DisplayName("excluir fornecedor com itens → 409")
    void excluirFornecedorComItens() throws Exception {
        Long fornecedorId = itemPorCodigo("ACO-304-2MM").getFornecedor().getId();
        mvc.perform(delete("/api/fornecedores/" + fornecedorId).header("Authorization", "Bearer " + token(ADMIN, SENHA_ADMIN)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("Não é possível excluir: fornecedor possui 3 item(ns) vinculado(s)."));
    }

    @Test
    @DisplayName("excluir item com movimentações → inativa e some da listagem, mas fica no histórico")
    void excluirItemComHistorico() throws Exception {
        String token = token(ADMIN, SENHA_ADMIN);
        Item item = itemPorCodigo("ACO-304-2MM");

        mvc.perform(delete("/api/itens/" + item.getId()).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acao").value("INATIVADO"));

        mvc.perform(get("/api/itens").param("busca", "ACO-304").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.totalElementos").value(0));
        mvc.perform(get("/api/movimentacoes").param("busca", "ACO-304").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.conteudo[0].itemCodigo").value("ACO-304-2MM"));
    }

    @Test
    @DisplayName("admin não pode excluir a si mesmo")
    void adminNaoExcluiASiMesmo() throws Exception {
        Usuario admin = usuarioRepository.findByEmailIgnoreCase(ADMIN).orElseThrow();
        mvc.perform(delete("/api/usuarios/" + admin.getId()).header("Authorization", "Bearer " + token(ADMIN, SENHA_ADMIN)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.mensagem").value("Você não pode excluir o próprio usuário."));
    }

    // ─── PATCH ───────────────────────────────────────────────────

    @Test
    @DisplayName("PATCH estoque mínimo atualiza o limite e recalcula a situação")
    void patchEstoqueMinimo() throws Exception {
        Item item = itemPorCodigo("ACO-304-2MM"); // 48 / mín 20 → Normal
        mvc.perform(patch("/api/itens/" + item.getId() + "/estoque-minimo")
                        .header("Authorization", "Bearer " + token(ADMIN, SENHA_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estoqueMinimo\": 50}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estoqueMinimo").value(50))
                .andExpect(jsonPath("$.quantidade").value(48))
                .andExpect(jsonPath("$.situacao").value("Crítico"));
    }

    @Test
    @DisplayName("PATCH estoque mínimo inválido → 400; Operador → 403")
    void patchEstoqueMinimoInvalidoOuSemPermissao() throws Exception {
        Item item = itemPorCodigo("ACO-304-2MM");
        mvc.perform(patch("/api/itens/" + item.getId() + "/estoque-minimo")
                        .header("Authorization", "Bearer " + token(ADMIN, SENHA_ADMIN))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estoqueMinimo\": -1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.estoqueMinimo").exists());
        mvc.perform(patch("/api/itens/" + item.getId() + "/estoque-minimo")
                        .header("Authorization", "Bearer " + token(OPERADOR, SENHA_PADRAO))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estoqueMinimo\": 5}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("PATCH status inativa usuário; admin não pode inativar a si mesmo")
    void patchStatusUsuario() throws Exception {
        String token = token(ADMIN, SENHA_ADMIN);
        Usuario pedro = usuarioRepository.findByEmailIgnoreCase(VISUALIZADOR).orElseThrow();
        mvc.perform(patch("/api/usuarios/" + pedro.getId() + "/status").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"Inativo\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Inativo"));

        Usuario admin = usuarioRepository.findByEmailIgnoreCase(ADMIN).orElseThrow();
        mvc.perform(patch("/api/usuarios/" + admin.getId() + "/status").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\": \"Inativo\"}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.mensagem").value("Você não pode inativar o próprio usuário."));
    }

    // ─── Consistência dos números (RN03) ─────────────────────────

    @Test
    @DisplayName("dashboard, alertas e relatório mostram o mesmo número de alertas")
    void numerosConsistentes() throws Exception {
        String token = token(VISUALIZADOR, SENHA_PADRAO);
        JsonNode dash = json.readTree(mvc.perform(get("/api/dashboard").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        JsonNode alertas = json.readTree(mvc.perform(get("/api/alertas").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        JsonNode rel = json.readTree(mvc.perform(get("/api/relatorios/abaixo-minimo").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());

        // Seed — Crítico: Chapa 1020 (8/15), Tubo Aço (6/10), Eletrodo 4,0 (4/15), Disco Corte (2/20),
        // Parafuso M12 (80/100). Em atenção (BAIXO): Eletrodo 3,25 (30/20 = exatamente 1,5 × mínimo).
        assertThat(dash.get("alertas").asLong()).isEqualTo(6);
        assertThat(alertas.get("resumo").get("criticos").asLong()).isEqualTo(5);
        assertThat(alertas.get("resumo").get("emAtencao").asLong()).isEqualTo(1);
        assertThat(alertas.get("resumo").get("total").asLong()).isEqualTo(6);
        assertThat(alertas.get("itens").size()).isEqualTo(6);
        // O relatório "Abaixo do Mínimo" lista só os críticos e informa os "Em atenção" no resumo.
        assertThat(rel.get("linhas").size()).isEqualTo(5);
        // Movimentações do seed foram deslocadas para a última semana (gráfico não fica vazio)
        assertThat(dash.get("entradas7Dias").asLong() + dash.get("saidas7Dias").asLong()).isGreaterThan(0);
    }

    @Test
    @DisplayName("relatório abaixo do mínimo respeita o filtro de categoria")
    void relatorioMinimoFiltraCategoria() throws Exception {
        mvc.perform(get("/api/relatorios/abaixo-minimo").param("categoria", "Soldagem")
                        .header("Authorization", "Bearer " + token(ADMIN, SENHA_ADMIN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.linhas.length()").value(1))
                .andExpect(jsonPath("$.linhas[0].codigo").value("ELE-4.0"));
    }
}
