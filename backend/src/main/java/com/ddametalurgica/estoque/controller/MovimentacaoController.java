package com.ddametalurgica.estoque.controller;

import com.ddametalurgica.estoque.config.Papeis;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.LimitesResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoRequest;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.TotaisResponse;
import com.ddametalurgica.estoque.service.MovimentacaoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.web.SortDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** Sem PUT/DELETE: histórico imutável (RN02). */
@RestController
@RequestMapping("/api/movimentacoes")
@Tag(name = "Movimentações")
public class MovimentacaoController {

    private final MovimentacaoService movimentacaoService;

    public MovimentacaoController(MovimentacaoService movimentacaoService) {
        this.movimentacaoService = movimentacaoService;
    }

    @Operation(summary = "Intervalo permitido para a data da movimentação (data mínima configurada e momento atual)")
    @GetMapping("/limites")
    @PreAuthorize(Papeis.TODOS)
    public LimitesResponse limites() {
        return movimentacaoService.limites();
    }

    @Operation(summary = "Totais (quantidade de registros e soma de entradas/saídas) para os filtros do histórico")
    @GetMapping("/totais")
    @PreAuthorize(Papeis.TODOS)
    public TotaisResponse totais(
            @RequestParam(required = false) String busca,
            @RequestParam(required = false) TipoMovimentacao tipo,
            @RequestParam(required = false) Long itemId,
            @RequestParam(required = false) Long usuarioId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim) {
        return movimentacaoService.totais(busca, tipo, itemId, usuarioId, dataInicio, dataFim);
    }

    @Operation(summary = "Histórico de movimentações com filtros (busca, tipo, item, usuário, período) e paginação")
    @GetMapping
    @PreAuthorize(Papeis.TODOS)
    public PaginaResponse<MovimentacaoResponse> listar(
            @RequestParam(required = false) String busca,
            @RequestParam(required = false) TipoMovimentacao tipo,
            @RequestParam(required = false) Long itemId,
            @RequestParam(required = false) Long usuarioId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @PageableDefault @SortDefault.SortDefaults({
                    @SortDefault(sort = "dataHora", direction = Sort.Direction.DESC),
                    @SortDefault(sort = "id", direction = Sort.Direction.DESC)}) Pageable pageable) {
        return movimentacaoService.listar(busca, tipo, itemId, usuarioId, dataInicio, dataFim, pageable);
    }

    @Operation(summary = "Registra ENTRADA ou SAÍDA e atualiza o saldo; 422 se saldo insuficiente")
    @PostMapping
    @PreAuthorize(Papeis.ADMIN_OPERADOR)
    @ResponseStatus(HttpStatus.CREATED)
    public MovimentacaoResponse registrar(@Valid @RequestBody MovimentacaoRequest req) {
        return movimentacaoService.registrar(req);
    }
}
