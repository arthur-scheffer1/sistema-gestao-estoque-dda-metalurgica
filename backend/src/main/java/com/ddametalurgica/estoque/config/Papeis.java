package com.ddametalurgica.estoque.config;

/** Expressões de @PreAuthorize conforme docs/permissoes.md. */
public final class Papeis {

    private Papeis() {
    }

    public static final String TODOS = "hasAnyRole('ADMINISTRADOR','OPERADOR','VISUALIZADOR')";
    public static final String ADMIN_OPERADOR = "hasAnyRole('ADMINISTRADOR','OPERADOR')";
    public static final String ADMIN = "hasRole('ADMINISTRADOR')";

    public static final String MENSAGEM_PROIBIDO = "Você não tem permissão para esta ação.";
}
