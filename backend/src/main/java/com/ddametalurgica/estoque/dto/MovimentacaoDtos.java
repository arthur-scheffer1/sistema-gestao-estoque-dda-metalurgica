package com.ddametalurgica.estoque.dto;

import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class MovimentacaoDtos {

    private MovimentacaoDtos() {
    }

    /** O usuário responsável NÃO vem do cliente: é sempre o autenticado (RN02). */
    public record MovimentacaoRequest(
            @NotNull(message = "Selecione um item") Long itemId,
            @NotNull(message = "Tipo obrigatório") TipoMovimentacao tipo,
            @NotNull(message = "Quantidade inválida") @Positive(message = "Quantidade inválida") Integer quantidade,
            LocalDateTime dataHora,
            @Size(max = 255, message = "Máximo de 255 caracteres") String observacao) {
    }

    public record MovimentacaoResponse(Long id, Long itemId, String itemCodigo, String itemNome,
                                       TipoMovimentacao tipo, int quantidade, LocalDateTime dataHora,
                                       Long usuarioId, String usuarioNome, int saldoAntes, int saldoDepois,
                                       String observacao) {
    }
}
