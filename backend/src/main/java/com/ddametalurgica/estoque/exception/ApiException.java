package com.ddametalurgica.estoque.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

/** Erro de negócio/validação com status HTTP e mensagem em português pronta para o toast. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final Map<String, String> campos;

    public ApiException(HttpStatus status, String mensagem, Map<String, String> campos) {
        super(mensagem);
        this.status = status;
        this.campos = campos == null ? Map.of() : Map.copyOf(campos);
    }

    /** 400 — erro em um campo específico do formulário. */
    public static ApiException campo(String campo, String mensagem) {
        return new ApiException(HttpStatus.BAD_REQUEST, mensagem, Map.of(campo, mensagem));
    }

    public static ApiException naoAutenticado(String mensagem) {
        return new ApiException(HttpStatus.UNAUTHORIZED, mensagem, null);
    }

    public static ApiException naoEncontrado(String mensagem) {
        return new ApiException(HttpStatus.NOT_FOUND, mensagem, null);
    }

    public static ApiException conflito(String mensagem) {
        return new ApiException(HttpStatus.CONFLICT, mensagem, null);
    }

    /** 422 — a requisição é válida, mas viola uma regra de negócio. */
    public static ApiException regra(String mensagem) {
        return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, mensagem, null);
    }

    /** 422 com destaque em um campo (ex.: saldo insuficiente na quantidade). */
    public static ApiException regra(String campo, String mensagem) {
        return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, mensagem, Map.of(campo, mensagem));
    }

    public HttpStatus getStatus() {
        return status;
    }

    public Map<String, String> getCampos() {
        return campos;
    }
}
