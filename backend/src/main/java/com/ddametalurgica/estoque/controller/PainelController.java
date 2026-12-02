package com.ddametalurgica.estoque.controller;

import com.ddametalurgica.estoque.config.Papeis;
import com.ddametalurgica.estoque.domain.Categoria;
import com.ddametalurgica.estoque.domain.Situacao;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoResponse;
import com.ddametalurgica.estoque.dto.PainelDtos.AlertasResponse;
import com.ddametalurgica.estoque.dto.PainelDtos.DashboardResponse;
import com.ddametalurgica.estoque.dto.PainelDtos.RelatorioResponse;
import com.ddametalurgica.estoque.dto.PainelDtos.ResumoAlertas;
import com.ddametalurgica.estoque.service.PainelService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** Dashboard, Alertas e Relatórios — somente leitura, liberados para os 3 perfis. */
@RestController
@Tag(name = "Dashboard, Alertas e Relatórios")
public class PainelController {

    private final PainelService painelService;

    public PainelController(PainelService painelService) {
        this.painelService = painelService;
    }

    @Operation(summary = "Indicadores do painel inicial (RN09)")
    @GetMapping("/api/dashboard")
    @PreAuthorize(Papeis.TODOS)
    public DashboardResponse dashboard() {
        return painelService.dashboard();
    }

    @Operation(summary = "Itens em alerta (Crítico e Em atenção) e resumo; filtros por categoria, fornecedor e situação")
    @GetMapping("/api/alertas")
    @PreAuthorize(Papeis.TODOS)
    public AlertasResponse alertas(@RequestParam(required = false) Categoria categoria,
                                   @RequestParam(required = false) Long fornecedorId,
                                   @RequestParam(required = false) Situacao situacao) {
        return painelService.alertas(categoria, fornecedorId, situacao);
    }

    @Operation(summary = "Contadores de alertas (COUNT no banco) para o menu lateral e o cabeçalho")
    @GetMapping("/api/alertas/resumo")
    @PreAuthorize(Papeis.TODOS)
    public ResumoAlertas resumoAlertas() {
        return painelService.resumoAlertas(null, null);
    }

    @Operation(summary = "Relatório de estoque atual")
    @GetMapping("/api/relatorios/estoque")
    @PreAuthorize(Papeis.TODOS)
    public RelatorioResponse<ItemResponse> estoque(@RequestParam(required = false) Categoria categoria) {
        return painelService.relatorioEstoque(categoria);
    }

    @Operation(summary = "Relatório de itens abaixo do mínimo")
    @GetMapping("/api/relatorios/abaixo-minimo")
    @PreAuthorize(Papeis.TODOS)
    public RelatorioResponse<ItemResponse> abaixoMinimo(@RequestParam(required = false) Categoria categoria) {
        return painelService.relatorioAbaixoMinimo(categoria);
    }

    @Operation(summary = "Relatório de movimentações (entradas, saídas ou todas) por período")
    @GetMapping("/api/relatorios/movimentacoes")
    @PreAuthorize(Papeis.TODOS)
    public RelatorioResponse<MovimentacaoResponse> movimentacoes(
            @RequestParam(required = false) TipoMovimentacao tipo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim) {
        return painelService.relatorioMovimentacoes(tipo, dataInicio, dataFim);
    }
}
