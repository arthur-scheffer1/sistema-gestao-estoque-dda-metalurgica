package com.ddametalurgica.estoque.controller;

import com.ddametalurgica.estoque.config.Papeis;
import com.ddametalurgica.estoque.domain.Categoria;
import com.ddametalurgica.estoque.domain.Situacao;
import com.ddametalurgica.estoque.dto.ComumDtos.ExclusaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.ItemDtos.EstoqueMinimoRequest;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemOpcao;
import org.springframework.web.bind.annotation.PatchMapping;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemRequest;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemResponse;
import com.ddametalurgica.estoque.service.ItemService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;

@RestController
@Tag(name = "Itens")
public class ItemController {

    private final ItemService itemService;

    public ItemController(ItemService itemService) {
        this.itemService = itemService;
    }

    @Operation(summary = "Lista itens ativos com busca, filtros (categoria, fornecedor, situação) e paginação")
    @GetMapping("/api/itens")
    @PreAuthorize(Papeis.TODOS)
    public PaginaResponse<ItemResponse> listar(@RequestParam(required = false) String busca,
                                               @RequestParam(required = false) Categoria categoria,
                                               @RequestParam(required = false) Long fornecedorId,
                                               @RequestParam(required = false) Situacao situacao,
                                               @PageableDefault(sort = "id") Pageable pageable) {
        return itemService.listar(busca, categoria, fornecedorId, situacao, pageable);
    }

    @Operation(summary = "Lista leve de itens ativos para o select de movimentação")
    @GetMapping("/api/itens/opcoes")
    @PreAuthorize(Papeis.ADMIN_OPERADOR)
    public List<ItemOpcao> opcoes() {
        return itemService.opcoes();
    }

    @Operation(summary = "Detalhe de um item (situação, margem e déficit calculados)")
    @GetMapping("/api/itens/{id}")
    @PreAuthorize(Papeis.TODOS)
    public ItemResponse buscar(@PathVariable Long id) {
        return itemService.buscar(id);
    }

    @Operation(summary = "Cadastra item; quantidadeInicial > 0 gera ENTRADA 'Saldo inicial'")
    @PostMapping("/api/itens")
    @PreAuthorize(Papeis.ADMIN)
    @ResponseStatus(HttpStatus.CREATED)
    public ItemResponse criar(@Valid @RequestBody ItemRequest req) {
        return itemService.criar(req);
    }

    @Operation(summary = "Atualiza dados do item (a quantidade não é alterada — RN01)")
    @PutMapping("/api/itens/{id}")
    @PreAuthorize(Papeis.ADMIN)
    public ItemResponse atualizar(@PathVariable Long id, @Valid @RequestBody ItemRequest req) {
        return itemService.atualizar(id, req);
    }

    @Operation(summary = "Altera apenas o estoque mínimo do item")
    @PatchMapping("/api/itens/{id}/estoque-minimo")
    @PreAuthorize(Papeis.ADMIN)
    public ItemResponse alterarEstoqueMinimo(@PathVariable Long id, @Valid @RequestBody EstoqueMinimoRequest req) {
        return itemService.alterarEstoqueMinimo(id, req.estoqueMinimo());
    }

    @Operation(summary = "Exclui o item ou, se tiver movimentações, inativa (RN04)")
    @DeleteMapping("/api/itens/{id}")
    @PreAuthorize(Papeis.ADMIN)
    public ExclusaoResponse excluir(@PathVariable Long id) {
        return itemService.excluir(id);
    }

    /** RN10: categorias fixas. */
    @Operation(summary = "Lista as categorias fixas")
    @GetMapping("/api/categorias")
    @PreAuthorize(Papeis.TODOS)
    public List<String> categorias() {
        return Arrays.stream(Categoria.values()).map(Categoria::getRotulo).toList();
    }
}
