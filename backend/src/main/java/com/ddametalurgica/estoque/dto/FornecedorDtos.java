package com.ddametalurgica.estoque.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class FornecedorDtos {

    private FornecedorDtos() {
    }

    public record FornecedorRequest(
            @NotBlank(message = "Nome obrigatório") @Size(max = 150, message = "Máximo de 150 caracteres") String nome,
            @NotBlank(message = "CNPJ obrigatório") @Size(max = 18, message = "CNPJ deve ter no máximo 18 caracteres (14 posições com máscara).") String cnpj,
            @Size(max = 100, message = "Máximo de 100 caracteres") String contato,
            @Email(message = "E-mail inválido") @Size(max = 150, message = "Máximo de 150 caracteres") String email,
            @Size(max = 20, message = "Máximo de 20 caracteres") String telefone,
            @Size(max = 100, message = "Máximo de 100 caracteres") String cidade,
            @Pattern(regexp = "^$|^[A-Za-z]{2}$", message = "UF deve ter 2 letras") String uf) {
    }

    /** CNPJ sai com máscara; campos opcionais vazios saem como "" (igual aos tipos do protótipo). */
    public record FornecedorResponse(Long id, String nome, String cnpj, String contato, String email,
                                     String telefone, String cidade, String uf, long totalItens) {
    }
}
