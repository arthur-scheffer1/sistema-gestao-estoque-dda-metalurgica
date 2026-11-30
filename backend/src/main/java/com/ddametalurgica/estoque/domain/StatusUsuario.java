package com.ddametalurgica.estoque.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum StatusUsuario implements EnumRotulado {
    ATIVO("Ativo"),
    INATIVO("Inativo");

    private final String rotulo;

    StatusUsuario(String rotulo) {
        this.rotulo = rotulo;
    }

    @Override
    @JsonValue
    public String getRotulo() {
        return rotulo;
    }

    @JsonCreator
    public static StatusUsuario de(String valor) {
        return EnumRotulado.de(StatusUsuario.class, valor);
    }
}
