package com.ddametalurgica.estoque.domain;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Enums do domínio que trafegam na API com o mesmo rótulo usado no protótipo
 * (ex.: "Tubulação", "Saída", "Administrador"). No banco fica o name() (ex.: TUBULACAO).
 * A conversão aceita tanto o rótulo quanto o name(), com ou sem acento.
 */
public interface EnumRotulado {

    String getRotulo();

    String name();

    static <E extends Enum<E> & EnumRotulado> E de(Class<E> tipo, String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String alvo = normalizar(valor);
        for (E e : tipo.getEnumConstants()) {
            if (e.name().equals(alvo) || normalizar(e.getRotulo()).equals(alvo)) {
                return e;
            }
        }
        throw new IllegalArgumentException("Valor inválido: " + valor);
    }

    static String normalizar(String texto) {
        return Normalizer.normalize(texto.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT)
                .replace(' ', '_');
    }
}
