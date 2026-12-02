package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.exception.ApiException;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * RN07 — normalização e validação dos dados do fornecedor (CNPJ, telefone e contato).
 * As mesmas regras existem no frontend em {@code frontend/src/utils/fornecedor.ts}.
 */
public final class DadosFornecedor {

    private DadosFornecedor() {
    }

    /** DDDs válidos no Brasil (Anatel). */
    private static final Set<String> DDDS = Set.of((
            "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 "
            + "51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 "
            + "91 92 93 94 95 96 97 98 99").split(" "));

    /** 14 posições sem máscara ou 18 caracteres com máscara (XX.XXX.XXX/XXXX-DV); DV sempre numérico. */
    private static final Pattern CNPJ = Pattern.compile(
            "[A-Z0-9]{12}[0-9]{2}|[A-Z0-9]{2}\\.[A-Z0-9]{3}\\.[A-Z0-9]{3}/[A-Z0-9]{4}-[0-9]{2}");
    private static final Pattern TELEFONE_CARACTERES = Pattern.compile("\\+?[0-9\\s().-]+");
    /** Fixo: DDD + 8 dígitos iniciando em 2-5. Celular: DDD + 9 + 8 dígitos. */
    private static final Pattern TELEFONE_NACIONAL = Pattern.compile("[0-9]{2}([2-5][0-9]{7}|9[0-9]{8})");
    private static final Pattern TEM_LETRA = Pattern.compile("\\p{L}");

    public static final int CONTATO_MAX = 100;

    // ─── CNPJ ────────────────────────────────────────────────────

    /**
     * Normaliza para 14 posições (maiúsculas, sem máscara) e valida os dígitos verificadores.
     * Aceita o CNPJ numérico e o alfanumérico (IN RFB nº 2.229/2024): cada caractere vale
     * (código ASCII − 48), ou seja, 0–9 → 0–9 e A–Z → 17–42; pesos 2 a 9 da direita para a esquerda;
     * DV = 0 se o resto da divisão por 11 for menor que 2, senão 11 − resto.
     */
    public static String cnpj(String valor) {
        String s = formatoCnpj(valor);
        if (!cnpjValido(s)) {
            throw ApiException.campo("cnpj", "CNPJ inválido: confira os dígitos verificadores.");
        }
        return s;
    }

    /**
     * Na edição, um CNPJ que já estava gravado e não foi alterado é aceito mesmo que não passe na
     * validação dos dígitos (registros antigos não são invalidados retroativamente).
     */
    public static String cnpjEdicao(String valor, String cnpjAtual) {
        String s = formatoCnpj(valor);
        if (s.equals(cnpjAtual)) {
            return s;
        }
        return cnpj(s);
    }

    private static String formatoCnpj(String valor) {
        String s = valor == null ? "" : valor.trim().toUpperCase(Locale.ROOT);
        if (!CNPJ.matcher(s).matches()) {
            throw ApiException.campo("cnpj",
                    "CNPJ inválido: informe 14 posições (ex.: 12.345.678/0001-95 ou 12.ABC.345/01DE-35).");
        }
        return s.replaceAll("[./-]", "");
    }

    /** {@code s} já normalizado com 14 posições. */
    static boolean cnpjValido(String s) {
        if (s == null || s.length() != 14 || s.chars().distinct().count() == 1) {
            return false;
        }
        return s.substring(12).equals(dv(s.substring(0, 12)) + dv(s.substring(0, 13)));
    }

    private static String dv(String base) {
        int soma = 0;
        for (int i = base.length() - 1, peso = 2; i >= 0; i--, peso = peso == 9 ? 2 : peso + 1) {
            soma += (base.charAt(i) - '0') * peso;
        }
        int resto = soma % 11;
        return Integer.toString(resto < 2 ? 0 : 11 - resto);
    }

    // ─── Telefone ────────────────────────────────────────────────

    /**
     * Opcional. Aceita fixo (10 dígitos) ou celular (11 dígitos) com DDD, com ou sem máscara e com ou sem
     * o prefixo +55 / 55. Grava só os dígitos nacionais (sem o 55).
     */
    public static String telefone(String valor) {
        return telefone(valor, null);
    }

    /** Na edição, um telefone antigo enviado sem alteração é mantido como está. */
    public static String telefone(String valor, String anterior) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        if (valor.equals(anterior)) {
            return anterior;
        }
        String s = valor.trim();
        if (!TELEFONE_CARACTERES.matcher(s).matches() || (s.startsWith("+") && !s.startsWith("+55"))) {
            throw telefoneInvalido();
        }
        String n = s.replaceAll("\\D", "");
        if (s.startsWith("+55") || ((n.length() == 12 || n.length() == 13) && n.startsWith("55"))) {
            n = n.substring(2);
        }
        if (!TELEFONE_NACIONAL.matcher(n).matches() || !DDDS.contains(n.substring(0, 2))) {
            throw telefoneInvalido();
        }
        return n;
    }

    private static ApiException telefoneInvalido() {
        return ApiException.campo("telefone",
                "Telefone inválido: informe DDD + número (fixo com 10 dígitos ou celular com 11).");
    }

    // ─── Contato ─────────────────────────────────────────────────

    /**
     * Opcional. Nome da pessoa responsável: remove espaços extras, até 100 caracteres e precisa ter ao menos
     * uma letra (não aceita só números). Um valor antigo enviado sem alteração é mantido como está.
     */
    public static String contato(String valor, String anterior) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        if (valor.equals(anterior)) {
            return anterior;
        }
        String s = valor.trim().replaceAll("\\s+", " ");
        if (s.length() > CONTATO_MAX) {
            throw ApiException.campo("contato", "Contato deve ter no máximo 100 caracteres.");
        }
        if (!TEM_LETRA.matcher(s).find()) {
            throw ApiException.campo("contato", "Contato deve ser o nome da pessoa responsável (não apenas números).");
        }
        return s;
    }
}
