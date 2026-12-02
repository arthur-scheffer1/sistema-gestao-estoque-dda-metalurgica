package com.ddametalurgica.estoque;

import com.ddametalurgica.estoque.domain.Categoria;
import com.ddametalurgica.estoque.domain.Fornecedor;
import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.TipoItem;
import com.ddametalurgica.estoque.repository.FornecedorRepository;
import com.ddametalurgica.estoque.repository.ItemRepository;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Integração (H2 + seed) das validações de fornecedor, dos alertas (Crítico / Em atenção), dos contadores
 * com mais de 100 produtos e da faixa de datas das movimentações. Cada teste é desfeito ao final.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ValidacoesIntegracaoTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired ItemRepository itemRepository;
    @Autowired FornecedorRepository fornecedorRepository;
    @Autowired MovimentacaoRepository movimentacaoRepository;

    private String admin;

    @BeforeEach
    void login() throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", "admin@ddametalurgica.com.br", "senha", "admin12345"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        admin = json.readTree(body).get("token").asText();
    }

    private MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder b) {
        return b.header("Authorization", "Bearer " + admin);
    }

    private JsonNode getJson(String url, String... params) throws Exception {
        MockHttpServletRequestBuilder b = auth(get(url));
        for (int i = 0; i < params.length; i += 2) {
            b.param(params[i], params[i + 1]);
        }
        return json.readTree(mvc.perform(b).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private Item itemPorCodigo(String codigo) {
        return itemRepository.findAll().stream().filter(i -> i.getCodigo().equals(codigo)).findFirst().orElseThrow();
    }

    private Map<String, Object> fornecedor(String cnpj, String contato, String telefone) {
        Map<String, Object> m = new HashMap<>();
        m.put("nome", "Fornecedor Teste");
        m.put("cnpj", cnpj);
        m.put("contato", contato);
        m.put("telefone", telefone);
        m.put("email", "teste@fornecedor.com.br");
        m.put("cidade", "São Paulo");
        m.put("uf", "SP");
        return m;
    }

    // ─── Fornecedores ────────────────────────────────────────────

    @Test
    @DisplayName("cria fornecedor com CNPJ alfanumérico válido, telefone +55 e contato normalizados")
    void criaFornecedorAlfanumerico() throws Exception {
        mvc.perform(auth(post("/api/fornecedores")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(fornecedor("12.abc.345/01de-35", "  Ana   Lúcia ", "+55 (11) 98765-4321"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cnpj").value("12.ABC.345/01DE-35"))
                .andExpect(jsonPath("$.contato").value("Ana Lúcia"))
                .andExpect(jsonPath("$.telefone").value("11987654321"));
    }

    @Test
    @DisplayName("fornecedor sem telefone e sem contato é aceito (campos opcionais)")
    void fornecedorSemTelefone() throws Exception {
        mvc.perform(auth(post("/api/fornecedores")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(fornecedor("11.222.333/0001-81", "", ""))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.telefone").value(""))
                .andExpect(jsonPath("$.contato").value(""));
    }

    @Test
    @DisplayName("CNPJ com DV inválido, acima do limite ou duplicado → 400 no campo cnpj")
    void cnpjInvalidoOuDuplicado() throws Exception {
        for (String cnpj : new String[]{"11.222.333/0001-82", "12.ABC.345/01DE-36", "11.222.333/0001-811"}) {
            mvc.perform(auth(post("/api/fornecedores")).contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(fornecedor(cnpj, "Ana", null))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.campos.cnpj").exists());
        }
        mvc.perform(auth(post("/api/fornecedores")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(fornecedor("11222333000181", "Ana", null))))
                .andExpect(status().isCreated());
        mvc.perform(auth(post("/api/fornecedores")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(fornecedor("11.222.333/0001-81", "Ana", null))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.cnpj").value("CNPJ já cadastrado."));
    }

    @Test
    @DisplayName("telefone acima do limite e contato numérico ou com mais de 100 caracteres → 400")
    void telefoneEContatoInvalidos() throws Exception {
        mvc.perform(auth(post("/api/fornecedores")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(fornecedor("11.222.333/0001-81", "Ana", "(11) 98765-43210"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.telefone").exists());
        mvc.perform(auth(post("/api/fornecedores")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(fornecedor("11.222.333/0001-81", "1199998888", null))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.contato").exists());
        mvc.perform(auth(post("/api/fornecedores")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(fornecedor("11.222.333/0001-81", "a".repeat(101), null))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.contato").exists());
    }

    @Test
    @DisplayName("edição: fornecedor antigo (CNPJ do seed sem DV válido) continua editável; troca de CNPJ é validada")
    void edicaoFornecedorLegado() throws Exception {
        Fornecedor f = itemPorCodigo("ACO-304-2MM").getFornecedor(); // CNPJ do seed: 12.345.678/0001-90
        Map<String, Object> body = fornecedor("12.345.678/0001-90", "Carlos Mendes Filho", "(11) 3344-5566");
        mvc.perform(auth(put("/api/fornecedores/" + f.getId())).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contato").value("Carlos Mendes Filho"));

        body.put("cnpj", "12.345.678/0001-91");
        mvc.perform(auth(put("/api/fornecedores/" + f.getId())).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.cnpj").exists());

        body.put("cnpj", "12.ABC.345/01DE-35");
        body.put("telefone", "11 99876-5432");
        mvc.perform(auth(put("/api/fornecedores/" + f.getId())).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cnpj").value("12.ABC.345/01DE-35"))
                .andExpect(jsonPath("$.telefone").value("11998765432"));
    }

    // ─── Alertas ─────────────────────────────────────────────────

    @Test
    @DisplayName("filtro de situação: Crítico, Em atenção e combinação com categoria e fornecedor")
    void filtrosDeAlertas() throws Exception {
        JsonNode criticos = getJson("/api/alertas", "situacao", "Crítico");
        assertThat(criticos.get("itens").size()).isEqualTo(5);
        criticos.get("itens").forEach(i -> assertThat(i.get("situacao").asText()).isEqualTo("Crítico"));
        // O resumo não depende do filtro de situação: os cards continuam com as duas contagens.
        assertThat(criticos.get("resumo").get("emAtencao").asLong()).isEqualTo(1);

        JsonNode atencao = getJson("/api/alertas", "situacao", "Em atenção");
        assertThat(atencao.get("itens").size()).isEqualTo(1);
        assertThat(atencao.get("itens").get(0).get("codigo").asText()).isEqualTo("ELE-3.25");
        assertThat(atencao.get("itens").get(0).get("situacao").asText()).isEqualTo("Baixo");

        Long eletrodos = itemPorCodigo("ELE-3.25").getFornecedor().getId();
        JsonNode combinado = getJson("/api/alertas", "categoria", "Soldagem", "fornecedorId", String.valueOf(eletrodos),
                "situacao", "Baixo");
        assertThat(combinado.get("itens").size()).isEqualTo(1);
        assertThat(combinado.get("resumo").get("criticos").asLong()).isEqualTo(1); // ELE-4.0
        assertThat(combinado.get("resumo").get("total").asLong()).isEqualTo(2);

        JsonNode vazio = getJson("/api/alertas", "categoria", "Lubrificação", "situacao", "Crítico");
        assertThat(vazio.get("itens").size()).isZero();

        mvc.perform(auth(get("/api/alertas")).param("situacao", "Normal")).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("alertas atualizam após entrada, saída e alteração do estoque mínimo")
    void alertasAcompanhamMovimentacoes() throws Exception {
        Item disco = itemPorCodigo("DISC-CORTE-7"); // 2 / mín 20 → Crítico
        mvc.perform(auth(post("/api/movimentacoes")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("itemId", disco.getId(), "tipo", "Entrada", "quantidade", 25))))
                .andExpect(status().isCreated()); // 27 / 20 → Em atenção
        JsonNode r = getJson("/api/alertas/resumo");
        assertThat(r.get("criticos").asLong()).isEqualTo(4);
        assertThat(r.get("emAtencao").asLong()).isEqualTo(2);

        mvc.perform(auth(post("/api/movimentacoes")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("itemId", disco.getId(), "tipo", "Entrada", "quantidade", 10))))
                .andExpect(status().isCreated()); // 37 / 20 → Normal
        r = getJson("/api/alertas/resumo");
        assertThat(r.get("total").asLong()).isEqualTo(5);

        Item oleo = itemPorCodigo("OLEO-LUB-20L"); // 12 / mín 5 → Normal
        mvc.perform(auth(patch("/api/itens/" + oleo.getId() + "/estoque-minimo"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"estoqueMinimo\": 12}"))
                .andExpect(status().isOk());
        r = getJson("/api/alertas/resumo");
        assertThat(r.get("criticos").asLong()).isEqualTo(5);
        assertThat(r.get("total").asLong()).isEqualTo(6);

        mvc.perform(auth(post("/api/movimentacoes")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("itemId", disco.getId(), "tipo", "Saída", "quantidade", 37))))
                .andExpect(status().isCreated()); // 0 / 20 → Crítico (zerado)
        r = getJson("/api/alertas/resumo");
        assertThat(r.get("criticos").asLong()).isEqualTo(6);
    }

    @Test
    @DisplayName("mais de 100 produtos: contadores por COUNT batem com a listagem, sem duplicidade e sem inativos")
    void maisDeCemProdutos() throws Exception {
        Fornecedor f = itemPorCodigo("ACO-304-2MM").getFornecedor();
        // 150 itens novos (mínimo 10): 50 críticos (q 0..10), 50 em atenção (q 11..15), 50 normais (q 16+).
        int esperadoCriticos = 5;
        int esperadoAtencao = 1;
        for (int n = 0; n < 150; n++) {
            int q = n < 50 ? n % 11 : n < 100 ? 11 + n % 5 : 16 + n;
            Item i = new Item();
            i.setCodigo(String.format("LOTE-%03d", n));
            i.setNome("Item de carga " + n);
            i.setCategoria(Categoria.OUTROS);
            i.setTipo(TipoItem.MATERIAL);
            i.setFornecedor(f);
            i.setQuantidade(q);
            i.setEstoqueMinimo(10);
            itemRepository.save(i);
            if (n < 50) esperadoCriticos++; else if (n < 100) esperadoAtencao++;
        }
        // Inativo em faixa de alerta: não pode ser contado.
        Item inativo = new Item();
        inativo.setCodigo("LOTE-INATIVO");
        inativo.setNome("Inativo");
        inativo.setCategoria(Categoria.OUTROS);
        inativo.setTipo(TipoItem.MATERIAL);
        inativo.setFornecedor(f);
        inativo.setQuantidade(0);
        inativo.setEstoqueMinimo(10);
        inativo.setAtivo(false);
        itemRepository.save(inativo);
        itemRepository.flush();

        JsonNode resumo = getJson("/api/alertas/resumo");
        assertThat(resumo.get("criticos").asLong()).isEqualTo(esperadoCriticos);   // 55
        assertThat(resumo.get("emAtencao").asLong()).isEqualTo(esperadoAtencao);   // 51
        assertThat(resumo.get("total").asLong()).isEqualTo(esperadoCriticos + esperadoAtencao);

        JsonNode alertas = getJson("/api/alertas");
        assertThat(alertas.get("itens").size()).isEqualTo(esperadoCriticos + esperadoAtencao);
        Set<Long> ids = new HashSet<>();
        alertas.get("itens").forEach(i -> ids.add(i.get("id").asLong()));
        assertThat(ids).hasSize(esperadoCriticos + esperadoAtencao);
        assertThat(alertas.get("resumo")).isEqualTo(resumo);

        JsonNode dash = getJson("/api/dashboard");
        assertThat(dash.get("totalItens").asLong()).isEqualTo(162);
        assertThat(dash.get("alertas").asLong()).isEqualTo(esperadoCriticos + esperadoAtencao);
        long somaDistribuicao = 0;
        for (JsonNode d : dash.get("distribuicao")) somaDistribuicao += d.get("quantidade").asLong();
        assertThat(somaDistribuicao).isEqualTo(162);

        // Listagem continua paginada (máx. 100 por página), com metadados para o total real.
        JsonNode pagina = getJson("/api/itens", "size", "100", "page", "0");
        assertThat(pagina.get("conteudo").size()).isEqualTo(100);
        assertThat(pagina.get("totalElementos").asLong()).isEqualTo(162);
        assertThat(pagina.get("totalPaginas").asInt()).isEqualTo(2);
        JsonNode pagina2 = getJson("/api/itens", "size", "100", "page", "1");
        assertThat(pagina2.get("conteudo").size()).isEqualTo(62);

        JsonNode criticosOutros = getJson("/api/alertas", "categoria", "Outros", "situacao", "Crítico");
        assertThat(criticosOutros.get("itens").size()).isEqualTo(50);
    }

    // ─── Movimentações: datas (RN06) ─────────────────────────────

    private void postarData(Object dataHora, int statusEsperado, String mensagem) throws Exception {
        Item item = itemPorCodigo("PAR-M10-30"); // saldo 450
        Map<String, Object> body = new HashMap<>(Map.of("itemId", item.getId(), "tipo", "Saída", "quantidade", 10));
        body.put("dataHora", dataHora);
        var r = mvc.perform(auth(post("/api/movimentacoes")).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(body))).andExpect(status().is(statusEsperado));
        if (mensagem != null) {
            r.andExpect(jsonPath("$.campos.dataHora").value(org.hamcrest.Matchers.containsString(mensagem)));
        }
    }

    @Test
    @DisplayName("API rejeita anos 0001/0002, data anterior ao limite, futura e inexistente sem alterar o saldo")
    void datasInvalidasNaApi() throws Exception {
        long movsAntes = movimentacaoRepository.count();
        postarData("0001-01-01T10:00:00", 400, "não pode ser anterior a 01/12/2026 00:00");
        postarData("0002-12-02T00:46:00", 400, "não pode ser anterior");
        postarData("2026-11-30T23:59:59", 400, "não pode ser anterior");
        postarData("2099-01-01T00:00:00", 400, "não pode estar no futuro");
        postarData("2026-02-30T10:00:00", 400, "Informe uma data e hora válidas.");
        postarData("2026-13-01T10:00:00", 400, "Informe uma data e hora válidas.");
        postarData("ontem", 400, "Informe uma data e hora válidas.");
        assertThat(itemPorCodigo("PAR-M10-30").getQuantidade()).isEqualTo(450);
        assertThat(movimentacaoRepository.count()).isEqualTo(movsAntes);
    }

    @Test
    @DisplayName("API aceita data exatamente no limite mínimo e devolve o ano completo")
    void dataNoLimiteMinimo() throws Exception {
        Item item = itemPorCodigo("PAR-M10-30");
        mvc.perform(auth(post("/api/movimentacoes")).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("itemId", item.getId(), "tipo", "Saída", "quantidade", 10,
                                "dataHora", "2026-12-01T00:00:00"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.dataHora").value("2026-12-01T00:00:00"))
                .andExpect(jsonPath("$.saldoDepois").value(440));
    }

    @Test
    @DisplayName("limites: data mínima configurada, agora do servidor e fuso America/Sao_Paulo")
    void limites() throws Exception {
        JsonNode l = getJson("/api/movimentacoes/limites");
        assertThat(l.get("dataMinima").asText()).isEqualTo("2026-12-01T00:00:00");
        assertThat(l.get("fuso").asText()).isEqualTo("America/Sao_Paulo");
        assertThat(l.get("dataMaxima").asText()).matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}");
    }

    @Test
    @DisplayName("totais do histórico são agregados no banco e respeitam os filtros")
    void totaisDoHistorico() throws Exception {
        JsonNode t = getJson("/api/movimentacoes/totais");
        assertThat(t.get("totalMovimentacoes").asLong()).isEqualTo(movimentacaoRepository.count());
        // Seed: entradas 20 + 200 + 20 + 10 = 250; saídas 15 + 5 + 30 + 4 + 8 + 5 + 3 + 2 = 72
        assertThat(t.get("quantidadeEntradas").asLong()).isEqualTo(250);
        assertThat(t.get("quantidadeSaidas").asLong()).isEqualTo(72);

        JsonNode s = getJson("/api/movimentacoes/totais", "tipo", "Saída", "busca", "disc");
        assertThat(s.get("totalMovimentacoes").asLong()).isEqualTo(1);
        assertThat(s.get("quantidadeEntradas").asLong()).isZero();
        assertThat(s.get("quantidadeSaidas").asLong()).isEqualTo(15);
    }
}
