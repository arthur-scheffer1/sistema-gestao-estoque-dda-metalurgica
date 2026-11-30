package com.ddametalurgica.estoque.domain;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;

/**
 * RN03 — Situação do item. ÚNICO lugar do sistema onde a regra é definida:
 * tanto o cálculo em memória ({@link #calcular}) quanto o filtro no banco ({@link #predicado}).
 *
 * <ul>
 *   <li>CRÍTICO: quantidade &lt;= estoqueMinimo (é alerta — RF04)</li>
 *   <li>BAIXO: estoqueMinimo &lt; quantidade &lt;= estoqueMinimo × 1,5 (só atenção)</li>
 *   <li>NORMAL: quantidade &gt; estoqueMinimo × 1,5</li>
 * </ul>
 * A comparação com 1,5 é feita em inteiros (quantidade × 2 &lt;= mínimo × 3) para evitar arredondamento.
 */
public enum Situacao implements EnumRotulado {
    NORMAL("Normal", 1),
    BAIXO("Baixo", 2),
    CRITICO("Crítico", 3);

    private final String rotulo;
    private final int gravidade;

    Situacao(String rotulo, int gravidade) {
        this.rotulo = rotulo;
        this.gravidade = gravidade;
    }

    public static Situacao calcular(int quantidade, int estoqueMinimo) {
        if (quantidade <= estoqueMinimo) {
            return CRITICO;
        }
        if ((long) quantidade * 2 <= (long) estoqueMinimo * 3) {
            return BAIXO;
        }
        return NORMAL;
    }

    public Predicate predicado(CriteriaBuilder cb, Expression<Integer> quantidade, Expression<Integer> estoqueMinimo) {
        return switch (this) {
            case CRITICO -> cb.le(quantidade, estoqueMinimo);
            case BAIXO -> cb.and(
                    cb.gt(quantidade, estoqueMinimo),
                    cb.le(cb.prod(quantidade, 2), cb.prod(estoqueMinimo, 3)));
            case NORMAL -> cb.gt(cb.prod(quantidade, 2), cb.prod(estoqueMinimo, 3));
        };
    }

    public boolean isAlerta() {
        return this == CRITICO;
    }

    public int getGravidade() {
        return gravidade;
    }

    @Override
    @JsonValue
    public String getRotulo() {
        return rotulo;
    }

    @JsonCreator
    public static Situacao de(String valor) {
        return EnumRotulado.de(Situacao.class, valor);
    }
}
