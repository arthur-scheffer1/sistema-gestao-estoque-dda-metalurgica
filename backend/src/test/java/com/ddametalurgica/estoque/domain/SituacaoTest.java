package com.ddametalurgica.estoque.domain;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

/** RN03 — limites exatos da regra de situação. */
class SituacaoTest {

    @Test
    @DisplayName("quantidade = mínimo → CRÍTICO (é alerta)")
    void igualAoMinimoECritico() {
        assertThat(Situacao.calcular(20, 20)).isEqualTo(Situacao.CRITICO);
        assertThat(Situacao.calcular(20, 20).isAlerta()).isTrue();
    }

    @Test
    @DisplayName("quantidade abaixo do mínimo → CRÍTICO")
    void abaixoDoMinimoECritico() {
        assertThat(Situacao.calcular(2, 20)).isEqualTo(Situacao.CRITICO);
    }

    @Test
    @DisplayName("quantidade = 1,5 × mínimo → BAIXO (alerta em atenção)")
    void igualAUmEMeioMinimoEBaixo() {
        assertThat(Situacao.calcular(30, 20)).isEqualTo(Situacao.BAIXO);
        assertThat(Situacao.calcular(30, 20).isAlerta()).isTrue();
    }

    @Test
    @DisplayName("mínimo + 1 → BAIXO")
    void logoAcimaDoMinimoEBaixo() {
        assertThat(Situacao.calcular(21, 20)).isEqualTo(Situacao.BAIXO);
    }

    @Test
    @DisplayName("acima de 1,5 × mínimo → NORMAL")
    void acimaDeUmEMeioMinimoENormal() {
        assertThat(Situacao.calcular(31, 20)).isEqualTo(Situacao.NORMAL);
        assertThat(Situacao.calcular(31, 20).isAlerta()).isFalse();
    }

    @Test
    @DisplayName("estoque zerado com mínimo positivo → CRÍTICO")
    void zerado() {
        assertThat(Situacao.calcular(0, 5)).isEqualTo(Situacao.CRITICO);
    }

    @Test
    @DisplayName("\"Em atenção\" (rótulo da tela de Alertas) é aceito como BAIXO")
    void rotuloEmAtencao() {
        assertThat(Situacao.de("Em atenção")).isEqualTo(Situacao.BAIXO);
        assertThat(Situacao.de("EM_ATENCAO")).isEqualTo(Situacao.BAIXO);
        assertThat(Situacao.de("Baixo")).isEqualTo(Situacao.BAIXO);
    }

    @ParameterizedTest(name = "mínimo ímpar 15: quantidade {0} → {1}")
    @CsvSource({"15, CRITICO", "16, BAIXO", "22, BAIXO", "23, NORMAL"})
    void minimoImparSemArredondamento(int quantidade, Situacao esperada) {
        // 1,5 × 15 = 22,5 → 22 ainda é BAIXO e 23 já é NORMAL
        assertThat(Situacao.calcular(quantidade, 15)).isEqualTo(esperada);
    }

    @Test
    @DisplayName("mínimo 0: só fica CRÍTICO com quantidade 0")
    void minimoZero() {
        assertThat(Situacao.calcular(0, 0)).isEqualTo(Situacao.CRITICO);
        assertThat(Situacao.calcular(1, 0)).isEqualTo(Situacao.NORMAL);
    }

    @Test
    @DisplayName("aceita rótulo do protótipo e nome do enum")
    void conversaoDeTexto() {
        assertThat(Situacao.de("Crítico")).isEqualTo(Situacao.CRITICO);
        assertThat(Situacao.de("CRITICO")).isEqualTo(Situacao.CRITICO);
        assertThat(TipoMovimentacao.de("Saída")).isEqualTo(TipoMovimentacao.SAIDA);
        assertThat(Categoria.de("Tubulação")).isEqualTo(Categoria.TUBULACAO);
    }
}
