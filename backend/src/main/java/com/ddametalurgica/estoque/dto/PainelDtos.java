package com.ddametalurgica.estoque.dto;

import com.ddametalurgica.estoque.domain.Situacao;

import java.time.LocalDate;
import java.util.List;

/** DTOs do Dashboard, Alertas e Relatórios. */
public final class PainelDtos {

    private PainelDtos() {
    }

    public record SerieDia(LocalDate data, String rotulo, int entradas, int saidas) {
    }

    public record DistribuicaoSituacao(Situacao situacao, long quantidade, int percentual) {
    }

    /** RN09. */
    public record DashboardResponse(long totalItens, long itensDisponiveis, long alertas,
                                    long entradas7Dias, long saidas7Dias,
                                    List<SerieDia> serie7Dias,
                                    List<DistribuicaoSituacao> distribuicao,
                                    List<ItemDtos.ItemResponse> alertasMaisGraves,
                                    List<MovimentacaoDtos.MovimentacaoResponse> movimentacoesRecentes) {
    }

    /** RN03: criticos = CRÍTICO; emAtencao = BAIXO (acima do mínimo, até 1,5 × mínimo); total = criticos + emAtencao. */
    public record ResumoAlertas(long criticos, long emAtencao, long total) {
    }

    public record AlertasResponse(ResumoAlertas resumo, List<ItemDtos.ItemResponse> itens) {
    }

    public record RelatorioResponse<T>(List<ComumDtos.ResumoItem> resumo, List<T> linhas) {
    }
}
