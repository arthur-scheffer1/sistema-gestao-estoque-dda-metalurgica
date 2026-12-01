package com.ddametalurgica.estoque.config;

import io.swagger.v3.core.converter.ModelConverters;
import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.ErroResponse;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(title = "DDA Metalúrgica — API de Gestão de Estoque", version = "1.0.0",
                description = "API do Sistema de Gestão de Estoque da DDA Metalúrgica. "
                        + "Faça login em POST /api/auth/login e use o token no header Authorization: Bearer <token>. "
                        + "Erros seguem o formato { status, erro, mensagem, campos }."),
        security = @SecurityRequirement(name = "bearer"))
@SecurityScheme(name = "bearer", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig {

    /** Documenta as respostas de erro padronizadas (ApiExceptionHandler) em cada operação. */
    @Bean
    OpenApiCustomizer respostasDeErro() {
        return openApi -> {
            ModelConverters.getInstance().read(ErroResponse.class)
                    .forEach((nome, schema) -> openApi.getComponents().addSchemas(nome, schema));
            Schema<?> erro = new Schema<>().$ref("#/components/schemas/ErroResponse");

            openApi.getPaths().forEach((caminho, item) -> item.readOperationsMap().forEach((metodo, op) -> {
                boolean publico = caminho.equals("/api/auth/login");
                boolean escrita = metodo != PathItem.HttpMethod.GET;
                boolean temId = caminho.contains("{id}");
                if (escrita) adicionar(op, "400", "Dados inválidos (detalhes em 'campos')", erro);
                adicionar(op, "401", publico ? "Usuário ou senha inválidos" : "Token ausente, inválido ou expirado", erro);
                if (!publico) adicionar(op, "403", "Perfil sem permissão para esta ação", erro);
                if (temId) adicionar(op, "404", "Recurso não encontrado", erro);
                if (metodo == PathItem.HttpMethod.DELETE && caminho.startsWith("/api/fornecedores")) {
                    adicionar(op, "409", "Fornecedor possui itens vinculados", erro);
                }
                if (escrita && !publico && (caminho.startsWith("/api/movimentacoes") || caminho.startsWith("/api/usuarios"))) {
                    adicionar(op, "422", "Regra de negócio violada (ex.: saldo insuficiente, último administrador)", erro);
                }
            }));
        };
    }

    private static void adicionar(Operation op, String codigo, String descricao, Schema<?> erro) {
        op.getResponses().putIfAbsent(codigo, new ApiResponse().description(descricao)
                .content(new Content().addMediaType("application/json", new MediaType().schema(erro))));
    }
}
