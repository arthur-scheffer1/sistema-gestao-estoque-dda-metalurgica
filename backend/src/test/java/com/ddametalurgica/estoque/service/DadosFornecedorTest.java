package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.exception.ApiException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** RN07 — CNPJ (numérico e alfanumérico), telefone e contato do fornecedor. */
class DadosFornecedorTest {

    private static void assertErroNoCampo(Runnable r, String campo) {
        assertThatThrownBy(r::run).isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getCampos()).containsKey(campo));
    }

    // ─── CNPJ ────────────────────────────────────────────────────

    @Test
    @DisplayName("CNPJ numérico válido, com ou sem máscara (inclusive colado com espaços)")
    void cnpjNumericoValido() {
        assertThat(DadosFornecedor.cnpj("11.222.333/0001-81")).isEqualTo("11222333000181");
        assertThat(DadosFornecedor.cnpj(" 11222333000181 ")).isEqualTo("11222333000181");
    }

    @Test
    @DisplayName("CNPJ alfanumérico válido — exemplo oficial da Receita Federal 12.ABC.345/01DE-35")
    void cnpjAlfanumericoValido() {
        assertThat(DadosFornecedor.cnpj("12.ABC.345/01DE-35")).isEqualTo("12ABC34501DE35");
        assertThat(DadosFornecedor.cnpj("12abc34501de35")).isEqualTo("12ABC34501DE35");
    }

    @ParameterizedTest
    @ValueSource(strings = {"11.222.333/0001-82", "12.ABC.345/01DE-36", "00.000.000/0000-00", "11111111111111"})
    @DisplayName("CNPJ com dígito verificador errado ou repetido → erro no campo cnpj")
    void cnpjDvInvalido(String cnpj) {
        assertErroNoCampo(() -> DadosFornecedor.cnpj(cnpj), "cnpj");
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "1122233300018", "112223330001811", "11.222.333/0001-811", "12.ABC.345/01DE-3A",
            "11 222 333 0001 81", "11.222.333/000181"})
    @DisplayName("CNPJ com tamanho/formato inválido (acima do limite, DV com letra, máscara errada) → erro")
    void cnpjFormatoInvalido(String cnpj) {
        assertErroNoCampo(() -> DadosFornecedor.cnpj(cnpj), "cnpj");
    }

    @Test
    @DisplayName("edição: CNPJ antigo não alterado é mantido mesmo com DV inválido; se alterado, é validado")
    void cnpjLegadoNaEdicao() {
        assertThat(DadosFornecedor.cnpjEdicao("12.345.678/0001-90", "12345678000190")).isEqualTo("12345678000190");
        assertErroNoCampo(() -> DadosFornecedor.cnpjEdicao("12.345.678/0001-91", "12345678000190"), "cnpj");
        assertThat(DadosFornecedor.cnpjEdicao("11.222.333/0001-81", "12345678000190")).isEqualTo("11222333000181");
    }

    // ─── Telefone ────────────────────────────────────────────────

    @Test
    @DisplayName("telefone fixo (10 dígitos) e celular (11 dígitos), com ou sem máscara")
    void telefoneValido() {
        assertThat(DadosFornecedor.telefone("(11) 3344-5566")).isEqualTo("1133445566");
        assertThat(DadosFornecedor.telefone("11987654321")).isEqualTo("11987654321");
        assertThat(DadosFornecedor.telefone("(51) 99876-5432")).isEqualTo("51998765432");
    }

    @Test
    @DisplayName("prefixo +55 / 55 é removido sem confundir com o DDD 55")
    void telefonePrefixoPais() {
        assertThat(DadosFornecedor.telefone("+55 (11) 98765-4321")).isEqualTo("11987654321");
        assertThat(DadosFornecedor.telefone("+55 11 3344-5566")).isEqualTo("1133445566");
        assertThat(DadosFornecedor.telefone("5511987654321")).isEqualTo("11987654321");
        // DDD 55 (Santa Maria/RS) sem código do país continua válido.
        assertThat(DadosFornecedor.telefone("(55) 99876-5432")).isEqualTo("55998765432");
    }

    @ParameterizedTest
    @ValueSource(strings = {"119876543210", "(11) 98765-43210", "+1 202 555 0100", "11 9876-abcd", "(20) 3344-5566",
            "(11) 1344-5566", "12345", "(11) 8765-43210"})
    @DisplayName("telefone acima do limite, com letras, DDD inexistente ou país diferente → erro")
    void telefoneInvalido(String telefone) {
        assertErroNoCampo(() -> DadosFornecedor.telefone(telefone), "telefone");
    }

    @Test
    @DisplayName("telefone é opcional; valor antigo não alterado é mantido na edição")
    void telefoneOpcionalELegado() {
        assertThat(DadosFornecedor.telefone(null)).isNull();
        assertThat(DadosFornecedor.telefone("   ")).isNull();
        assertThat(DadosFornecedor.telefone("ramal 23", "ramal 23")).isEqualTo("ramal 23");
    }

    // ─── Contato ─────────────────────────────────────────────────

    @Test
    @DisplayName("contato aceita nomes compostos e acentos e remove espaços extras")
    void contatoValido() {
        assertThat(DadosFornecedor.contato("  Maria   da Conceição  D'Ávila ", null)).isEqualTo("Maria da Conceição D'Ávila");
        assertThat(DadosFornecedor.contato("", null)).isNull();
        assertThat(DadosFornecedor.contato("a".repeat(100), null)).hasSize(100);
    }

    @Test
    @DisplayName("contato acima de 100 caracteres ou só com números → erro; valor antigo não alterado é mantido")
    void contatoInvalido() {
        assertErroNoCampo(() -> DadosFornecedor.contato("a".repeat(101), null), "contato");
        assertErroNoCampo(() -> DadosFornecedor.contato("11 98765 4321", null), "contato");
        assertErroNoCampo(() -> DadosFornecedor.contato("(11) 3344-5566", null), "contato");
        assertThat(DadosFornecedor.contato("12345", "12345")).isEqualTo("12345");
    }
}
