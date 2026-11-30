package com.ddametalurgica.estoque.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum Categoria implements EnumRotulado {
    CHAPA("Chapa"),
    TUBULACAO("Tubulação"),
    SOLDAGEM("Soldagem"),
    ABRASIVOS("Abrasivos"),
    FIXACAO("Fixação"),
    PERFIL("Perfil"),
    LUBRIFICACAO("Lubrificação"),
    OUTROS("Outros");

    private final String rotulo;

    Categoria(String rotulo) {
        this.rotulo = rotulo;
    }

    @Override
    @JsonValue
    public String getRotulo() {
        return rotulo;
    }

    @JsonCreator
    public static Categoria de(String valor) {
        return EnumRotulado.de(Categoria.class, valor);
    }
}
