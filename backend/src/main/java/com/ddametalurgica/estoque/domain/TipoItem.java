package com.ddametalurgica.estoque.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum TipoItem implements EnumRotulado {
    MATERIAL("Material"),
    PRODUTO("Produto"),
    INSUMO("Insumo");

    private final String rotulo;

    TipoItem(String rotulo) {
        this.rotulo = rotulo;
    }

    @Override
    @JsonValue
    public String getRotulo() {
        return rotulo;
    }

    @JsonCreator
    public static TipoItem de(String valor) {
        return EnumRotulado.de(TipoItem.class, valor);
    }
}
