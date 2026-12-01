package com.ddametalurgica.estoque.controller;

import com.ddametalurgica.estoque.config.Papeis;
import com.ddametalurgica.estoque.dto.ComumDtos.ExclusaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.OpcaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.FornecedorDtos.FornecedorRequest;
import com.ddametalurgica.estoque.dto.FornecedorDtos.FornecedorResponse;
import com.ddametalurgica.estoque.service.FornecedorService;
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
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/fornecedores")
@Tag(name = "Fornecedores")
public class FornecedorController {

    private final FornecedorService fornecedorService;

    public FornecedorController(FornecedorService fornecedorService) {
        this.fornecedorService = fornecedorService;
    }

    @Operation(summary = "Lista fornecedores com busca (nome, CNPJ, cidade, contato) e paginação")
    @GetMapping
    @PreAuthorize(Papeis.TODOS)
    public PaginaResponse<FornecedorResponse> listar(@RequestParam(required = false) String busca,
                                                     @PageableDefault(sort = "id") Pageable pageable) {
        return fornecedorService.listar(busca, pageable);
    }

    @Operation(summary = "Lista leve de fornecedores para selects")
    @GetMapping("/opcoes")
    @PreAuthorize(Papeis.TODOS)
    public List<OpcaoResponse> opcoes() {
        return fornecedorService.opcoes();
    }

    @Operation(summary = "Detalhe de um fornecedor")
    @GetMapping("/{id}")
    @PreAuthorize(Papeis.TODOS)
    public FornecedorResponse buscar(@PathVariable Long id) {
        return fornecedorService.buscar(id);
    }

    @Operation(summary = "Cadastra fornecedor (CNPJ único, 14 dígitos)")
    @PostMapping
    @PreAuthorize(Papeis.ADMIN)
    @ResponseStatus(HttpStatus.CREATED)
    public FornecedorResponse criar(@Valid @RequestBody FornecedorRequest req) {
        return fornecedorService.criar(req);
    }

    @Operation(summary = "Atualiza fornecedor")
    @PutMapping("/{id}")
    @PreAuthorize(Papeis.ADMIN)
    public FornecedorResponse atualizar(@PathVariable Long id, @Valid @RequestBody FornecedorRequest req) {
        return fornecedorService.atualizar(id, req);
    }

    @Operation(summary = "Exclui fornecedor; 409 se houver itens vinculados (RN04)")
    @DeleteMapping("/{id}")
    @PreAuthorize(Papeis.ADMIN)
    public ExclusaoResponse excluir(@PathVariable Long id) {
        return fornecedorService.excluir(id);
    }
}
