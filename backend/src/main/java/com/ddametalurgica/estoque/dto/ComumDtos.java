package com.ddametalurgica.estoque.dto;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Map;
import java.util.function.Function;

public final class ComumDtos {

    private ComumDtos() {
    }

    /** Formato padrão de erro da API. */
    public record ErroResponse(int status, String erro, String mensagem, Map<String, String> campos) {
    }

    public record PaginaResponse<T>(List<T> conteudo, int pagina, int tamanho, long totalElementos, int totalPaginas) {

        public static <E, T> PaginaResponse<T> de(Page<E> page, Function<E, T> mapper) {
            return new PaginaResponse<>(
                    page.getContent().stream().map(mapper).toList(),
                    page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
        }
    }

    public record OpcaoResponse(Long id, String nome) {
    }

    /** Resposta dos DELETE que podem excluir de fato ou inativar (RN04). */
    public record ExclusaoResponse(String acao, String mensagem) {

        public static ExclusaoResponse excluido(String mensagem) {
            return new ExclusaoResponse("EXCLUIDO", mensagem);
        }

        public static ExclusaoResponse inativado(String mensagem) {
            return new ExclusaoResponse("INATIVADO", mensagem);
        }
    }

    public record ResumoItem(String rotulo, long valor) {
    }
}
