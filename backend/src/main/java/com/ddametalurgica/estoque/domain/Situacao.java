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
 *   <li>CRÍTICO: quantidade &lt;= estoqueMinimo (alerta "Crítico" — RF04)</li>
 *   <li>BAIXO: estoqueMinimo &lt; quantidade &lt;= estoqueMinimo × 1,5 (alerta "Em atenção")</li>
 *   <li>NORMAL: quantidade &gt; estoqueMinimo × 1,5 (não é alerta)</li>
 * </ul>
 * Alerta = CRÍTICO ou BAIXO, isto é, quantidade × 2 &lt;= mínimo × 3 ({@link #predicadoAlerta}).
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

    /** Filtro no banco equivalente a {@link #isAlerta()} (CRÍTICO ou BAIXO). */
    public static Predicate predicadoAlerta(CriteriaBuilder cb, Expression<Integer> quantidade,
                                            Expression<Integer> estoqueMinimo) {
        return cb.le(cb.prod(quantidade, 2), cb.prod(estoqueMinimo, 3));
    }

    /** CRÍTICO e BAIXO ("Em atenção") aparecem nos Alertas; NORMAL não. */
    public boolean isAlerta() {
        return this != NORMAL;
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
        // "Em atenção" é o rótulo da tela de Alertas para o nível BAIXO.
        if (valor != null && !valor.isBlank() && EnumRotulado.normalizar(valor).equals("EM_ATENCAO")) {
            return BAIXO;
        }
        return EnumRotulado.de(Situacao.class, valor);
    }
}
