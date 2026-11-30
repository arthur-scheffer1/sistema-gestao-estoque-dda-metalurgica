package com.ddametalurgica.estoque.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum TipoMovimentacao implements EnumRotulado {
    ENTRADA("Entrada"),
    SAIDA("Saída");

    private final String rotulo;

    TipoMovimentacao(String rotulo) {
        this.rotulo = rotulo;
    }

    @Override
    @JsonValue
    public String getRotulo() {
        return rotulo;
    }

    @JsonCreator
    public static TipoMovimentacao de(String valor) {
        return EnumRotulado.de(TipoMovimentacao.class, valor);
    }
}
