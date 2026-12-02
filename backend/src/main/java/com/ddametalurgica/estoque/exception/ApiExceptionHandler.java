package com.ddametalurgica.estoque.exception;

import com.ddametalurgica.estoque.config.Papeis;
import com.ddametalurgica.estoque.dto.ComumDtos.ErroResponse;
import com.fasterxml.jackson.databind.JsonMappingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.mapping.PropertyReferenceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.LinkedHashMap;
import java.util.Map;

/** Erros sempre no formato { status, erro, mensagem, campos }, com mensagens em português. */
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ErroResponse> api(ApiException ex) {
        return resposta(ex.getStatus(), ex.getMessage(), ex.getCampos());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErroResponse> validacao(MethodArgumentNotValidException ex) {
        Map<String, String> campos = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(e -> campos.putIfAbsent(e.getField(), e.getDefaultMessage()));
        String mensagem = campos.size() == 1 ? campos.values().iterator().next() : "Verifique os campos destacados.";
        return resposta(HttpStatus.BAD_REQUEST, mensagem, campos);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ErroResponse> corpoInvalido(HttpMessageNotReadableException ex) {
        if (ex.getCause() instanceof JsonMappingException jme && !jme.getPath().isEmpty()) {
            String campo = jme.getPath().get(jme.getPath().size() - 1).getFieldName();
            if ("dataHora".equals(campo)) {
                // Ex.: 2026-02-30T10:00 (data inexistente) ou formato fora do padrão AAAA-MM-DDTHH:mm[:ss].
                String msg = "Informe uma data e hora válidas.";
                return resposta(HttpStatus.BAD_REQUEST, msg, Map.of(campo, msg));
            }
            if (campo != null) {
                return resposta(HttpStatus.BAD_REQUEST, "Valor inválido.", Map.of(campo, "Valor inválido."));
            }
        }
        return resposta(HttpStatus.BAD_REQUEST, "Requisição inválida.", null);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ErroResponse> parametroInvalido(MethodArgumentTypeMismatchException ex) {
        return resposta(HttpStatus.BAD_REQUEST, "Parâmetro inválido: " + ex.getName() + ".", null);
    }

    @ExceptionHandler(PropertyReferenceException.class)
    ResponseEntity<ErroResponse> ordenacaoInvalida(PropertyReferenceException ex) {
        return resposta(HttpStatus.BAD_REQUEST, "Ordenação inválida: " + ex.getPropertyName() + ".", null);
    }

    @ExceptionHandler({AccessDeniedException.class, AuthorizationDeniedException.class})
    ResponseEntity<ErroResponse> proibido(RuntimeException ex) {
        return resposta(HttpStatus.FORBIDDEN, Papeis.MENSAGEM_PROIBIDO, null);
    }

    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<ErroResponse> naoAutenticado(AuthenticationException ex) {
        return resposta(HttpStatus.UNAUTHORIZED, "Autenticação necessária. Faça login para continuar.", null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErroResponse> integridade(DataIntegrityViolationException ex) {
        log.warn("Violação de integridade: {}", ex.getMostSpecificCause().getMessage());
        return resposta(HttpStatus.CONFLICT, "A operação viola uma restrição dos dados cadastrados.", null);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    ResponseEntity<ErroResponse> naoEncontrado(NoResourceFoundException ex) {
        return resposta(HttpStatus.NOT_FOUND, "Recurso não encontrado.", null);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ResponseEntity<ErroResponse> metodo(HttpRequestMethodNotSupportedException ex) {
        return resposta(HttpStatus.METHOD_NOT_ALLOWED, "Operação não permitida.", null);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErroResponse> inesperado(Exception ex) {
        log.error("Erro inesperado", ex);
        return resposta(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno. Tente novamente.", null);
    }

    private ResponseEntity<ErroResponse> resposta(HttpStatus status, String mensagem, Map<String, String> campos) {
        return ResponseEntity.status(status)
                .body(new ErroResponse(status.value(), status.getReasonPhrase(), mensagem,
                        campos == null ? Map.of() : campos));
    }
}
