package com.ddametalurgica.estoque.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum Perfil implements EnumRotulado {
    ADMINISTRADOR("Administrador"),
    OPERADOR("Operador"),
    VISUALIZADOR("Visualizador");

    private final String rotulo;

    Perfil(String rotulo) {
        this.rotulo = rotulo;
    }

    @Override
    @JsonValue
    public String getRotulo() {
        return rotulo;
    }

    @JsonCreator
    public static Perfil de(String valor) {
        return EnumRotulado.de(Perfil.class, valor);
    }
}
