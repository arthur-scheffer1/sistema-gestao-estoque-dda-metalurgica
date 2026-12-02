package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.Categoria;
import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.Movimentacao;
import com.ddametalurgica.estoque.domain.Situacao;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import com.ddametalurgica.estoque.dto.ComumDtos.ResumoItem;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoResponse;
import com.ddametalurgica.estoque.dto.PainelDtos.AlertasResponse;
import com.ddametalurgica.estoque.dto.PainelDtos.DashboardResponse;
import com.ddametalurgica.estoque.dto.PainelDtos.DistribuicaoSituacao;
import com.ddametalurgica.estoque.dto.PainelDtos.RelatorioResponse;
import com.ddametalurgica.estoque.dto.PainelDtos.ResumoAlertas;
import com.ddametalurgica.estoque.dto.PainelDtos.SerieDia;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.mapper.DtoMapper;
import com.ddametalurgica.estoque.repository.ItemRepository;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * Dashboard (RN09), Alertas (RN03) e Relatórios (RN08).
 * Todos usam a mesma regra de situação ({@link Situacao#calcular}), então os números batem entre as telas.
 */
@Service
@Transactional(readOnly = true)
public class PainelService {

    private static final DateTimeFormatter ROTULO_DIA = DateTimeFormatter.ofPattern("dd/MM");

    private final ItemService itemService;
    private final ItemRepository itemRepository;
    private final MovimentacaoService movimentacaoService;
    private final MovimentacaoRepository movimentacaoRepository;
    private final Clock clock;

    public PainelService(ItemService itemService, ItemRepository itemRepository,
                         MovimentacaoService movimentacaoService, MovimentacaoRepository movimentacaoRepository,
                         Clock clock) {
        this.itemService = itemService;
        this.itemRepository = itemRepository;
        this.movimentacaoService = movimentacaoService;
        this.movimentacaoRepository = movimentacaoRepository;
        this.clock = clock;
    }

    // ─── Dashboard ───────────────────────────────────────────────

    /** Indicadores por COUNT no banco: não dependem de paginação nem do que o navegador carregou. */
    public DashboardResponse dashboard() {
        long total = itemService.contar(null, null, null);
        long disponiveis = itemRepository.count(ItemService.filtro(null, null, null, null)
                .and((root, query, cb) -> cb.gt(root.get("quantidade"), 0)));
        List<Item> alertas = itemService.listarAlertas(null, null, null);

        LocalDate hoje = LocalDate.now(clock);
        LocalDate inicio = hoje.minusDays(6);
        List<Movimentacao> ultimos7 = movimentacaoRepository.findByDataHoraGreaterThanEqual(inicio.atStartOfDay());

        List<SerieDia> serie = new ArrayList<>();
        for (LocalDate dia = inicio; !dia.isAfter(hoje); dia = dia.plusDays(1)) {
            LocalDate d = dia;
            int entradas = somar(ultimos7, d, TipoMovimentacao.ENTRADA);
            int saidas = somar(ultimos7, d, TipoMovimentacao.SAIDA);
            serie.add(new SerieDia(d, d.format(ROTULO_DIA), entradas, saidas));
        }

        List<DistribuicaoSituacao> distribuicao = new ArrayList<>();
        for (Situacao s : Situacao.values()) {
            long n = itemService.contar(null, null, s);
            int pct = total == 0 ? 0 : (int) Math.round(n * 100.0 / total);
            distribuicao.add(new DistribuicaoSituacao(s, n, pct));
        }

        return new DashboardResponse(
                total,
                disponiveis,
                alertas.size(),
                ultimos7.stream().filter(m -> m.getTipo() == TipoMovimentacao.ENTRADA).count(),
                ultimos7.stream().filter(m -> m.getTipo() == TipoMovimentacao.SAIDA).count(),
                serie,
                distribuicao,
                alertas.stream().limit(5).map(DtoMapper::item).toList(),
                movimentacaoRepository.findTop5ByOrderByDataHoraDescIdDesc().stream().map(DtoMapper::movimentacao).toList());
    }

    // ─── Alertas ─────────────────────────────────────────────────

    /**
     * RN03: alertas = Crítico + Em atenção (BAIXO). O resumo respeita categoria/fornecedor, mas não o filtro
     * de situação, para que os cards continuem mostrando as duas contagens; a lista respeita os três filtros.
     */
    public AlertasResponse alertas(Categoria categoria, Long fornecedorId, Situacao situacao) {
        if (situacao == Situacao.NORMAL) {
            throw ApiException.campo("situacao", "Situação inválida para alertas. Use Crítico ou Em atenção.");
        }
        return new AlertasResponse(
                resumoAlertas(categoria, fornecedorId),
                itemService.listarAlertas(categoria, fornecedorId, situacao).stream().map(DtoMapper::item).toList());
    }

    /** Contadores do menu lateral e do cabeçalho (COUNT no banco). */
    public ResumoAlertas resumoAlertas(Categoria categoria, Long fornecedorId) {
        long criticos = itemService.contar(categoria, fornecedorId, Situacao.CRITICO);
        long emAtencao = itemService.contar(categoria, fornecedorId, Situacao.BAIXO);
        return new ResumoAlertas(criticos, emAtencao, criticos + emAtencao);
    }

    // ─── Relatórios ──────────────────────────────────────────────

    public RelatorioResponse<ItemResponse> relatorioEstoque(Categoria categoria) {
        List<Item> itens = itemService.listarAtivos(categoria, null);
        return new RelatorioResponse<>(
                List.of(new ResumoItem("Total de Itens", itens.size()),
                        new ResumoItem("Total em Estoque", itens.stream().mapToLong(Item::getQuantidade).sum()),
                        new ResumoItem("Alertas", itens.stream().filter(i -> i.getSituacao().isAlerta()).count())),
                itens.stream().map(DtoMapper::item).toList());
    }

    /**
     * RN08: respeita o filtro de categoria. Lista apenas os itens no mínimo ou abaixo (Crítico), como o
     * nome do relatório indica; os itens "Em atenção" aparecem só como contador.
     */
    public RelatorioResponse<ItemResponse> relatorioAbaixoMinimo(Categoria categoria) {
        List<Item> criticos = itemService.listarAlertas(categoria, null, Situacao.CRITICO);
        return new RelatorioResponse<>(
                List.of(new ResumoItem("Abaixo do Mínimo", criticos.size()),
                        new ResumoItem("Déficit Total", criticos.stream()
                                .mapToLong(i -> Math.max(0, i.getEstoqueMinimo() - i.getQuantidade())).sum()),
                        new ResumoItem("Em Atenção", itemService.contar(categoria, null, Situacao.BAIXO))),
                criticos.stream().map(DtoMapper::item).toList());
    }

    public RelatorioResponse<MovimentacaoResponse> relatorioMovimentacoes(TipoMovimentacao tipo, LocalDate dataInicio,
                                                                          LocalDate dataFim) {
        List<Movimentacao> movs = movimentacaoService.listarTodas(tipo, dataInicio, dataFim);
        List<ResumoItem> resumo;
        if (tipo == null) {
            resumo = List.of(new ResumoItem("Total", movs.size()),
                    new ResumoItem("Entradas", movs.stream().filter(m -> m.getTipo() == TipoMovimentacao.ENTRADA).count()),
                    new ResumoItem("Saídas", movs.stream().filter(m -> m.getTipo() == TipoMovimentacao.SAIDA).count()));
        } else {
            resumo = List.of(new ResumoItem(tipo == TipoMovimentacao.ENTRADA ? "Entradas" : "Saídas", movs.size()),
                    new ResumoItem("Quantidade Total", movs.stream().mapToLong(Movimentacao::getQuantidade).sum()),
                    new ResumoItem("Itens Distintos", movs.stream().map(m -> m.getItem().getId()).distinct().count()));
        }
        return new RelatorioResponse<>(resumo, movs.stream().map(DtoMapper::movimentacao).toList());
    }

    private static int somar(List<Movimentacao> movs, LocalDate dia, TipoMovimentacao tipo) {
        return movs.stream()
                .filter(m -> m.getTipo() == tipo && m.getDataHora().toLocalDate().equals(dia))
                .mapToInt(Movimentacao::getQuantidade).sum();
    }
}
