package com.ddametalurgica.estoque.dto;

import com.ddametalurgica.estoque.domain.Categoria;
import com.ddametalurgica.estoque.domain.Situacao;
import com.ddametalurgica.estoque.domain.TipoItem;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public final class ItemDtos {

    private ItemDtos() {
    }

    /**
     * Cadastro/edição de item. Não há campo "quantidade" (RN01):
     * {@code quantidadeInicial} só é usado no cadastro e gera uma ENTRADA "Saldo inicial";
     * no PUT ele é ignorado.
     */
    public record ItemRequest(
            @NotBlank(message = "Código obrigatório") @Size(max = 40, message = "Máximo de 40 caracteres") String codigo,
            @NotBlank(message = "Nome obrigatório") @Size(max = 150, message = "Máximo de 150 caracteres") String nome,
            @Size(max = 500, message = "Máximo de 500 caracteres") String descricao,
            @NotNull(message = "Categoria obrigatória") Categoria categoria,
            @NotNull(message = "Tipo obrigatório") TipoItem tipo,
            @NotNull(message = "Fornecedor obrigatório") Long fornecedorId,
            @NotNull(message = "Estoque mínimo obrigatório") @PositiveOrZero(message = "Estoque mínimo inválido") Integer estoqueMinimo,
            @PositiveOrZero(message = "Quantidade inválida") Integer quantidadeInicial) {
    }

    public record ItemResponse(Long id, String codigo, String nome, String descricao, Categoria categoria,
                               TipoItem tipo, Long fornecedorId, String fornecedorNome, int quantidade,
                               int estoqueMinimo, Situacao situacao, int margem, int deficit, boolean ativo) {
    }

    /** PATCH: ajusta só o estoque mínimo do item (RF04). */
    public record EstoqueMinimoRequest(
            @NotNull(message = "Estoque mínimo obrigatório") @PositiveOrZero(message = "Estoque mínimo inválido") Integer estoqueMinimo) {
    }

    /** Lista leve para o select da nova movimentação. */
    public record ItemOpcao(Long id, String codigo, String nome, int quantidade, int estoqueMinimo) {
    }
}
