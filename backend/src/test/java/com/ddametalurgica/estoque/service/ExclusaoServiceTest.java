package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.Fornecedor;
import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.dto.ComumDtos.ExclusaoResponse;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.repository.FornecedorRepository;
import com.ddametalurgica.estoque.repository.ItemRepository;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.Clock;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** RN04 — exclusões. */
@ExtendWith(MockitoExtension.class)
class ExclusaoServiceTest {

    @Mock ItemRepository itemRepository;
    @Mock FornecedorRepository fornecedorRepository;
    @Mock MovimentacaoRepository movimentacaoRepository;
    @Mock MovimentacaoService movimentacaoService;
    @Mock AuthService authService;

    private ItemService itemService() {
        return new ItemService(itemRepository, fornecedorRepository, movimentacaoRepository, movimentacaoService,
                authService, Clock.systemDefaultZone());
    }

    private Item item() {
        Item i = new Item();
        i.setId(7L);
        i.setCodigo("DISC-CORTE-7");
        return i;
    }

    @Test
    @DisplayName("fornecedor com itens vinculados → 409 com a quantidade de itens")
    void fornecedorComItens() {
        Fornecedor f = new Fornecedor();
        f.setId(1L);
        when(fornecedorRepository.findById(1L)).thenReturn(Optional.of(f));
        when(itemRepository.countByFornecedorId(1L)).thenReturn(3L);

        FornecedorService service = new FornecedorService(fornecedorRepository, itemRepository);

        assertThatThrownBy(() -> service.excluir(1L))
                .isInstanceOf(ApiException.class)
                .hasMessage("Não é possível excluir: fornecedor possui 3 item(ns) vinculado(s).")
                .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.CONFLICT));
        verify(fornecedorRepository, never()).delete(any(Fornecedor.class));
    }

    @Test
    @DisplayName("fornecedor sem itens é excluído")
    void fornecedorSemItens() {
        Fornecedor f = new Fornecedor();
        f.setId(2L);
        when(fornecedorRepository.findById(2L)).thenReturn(Optional.of(f));
        when(itemRepository.countByFornecedorId(2L)).thenReturn(0L);

        ExclusaoResponse r = new FornecedorService(fornecedorRepository, itemRepository).excluir(2L);

        assertThat(r.acao()).isEqualTo("EXCLUIDO");
        verify(fornecedorRepository).delete(f);
    }

    @Test
    @DisplayName("item com movimentações é inativado (não excluído)")
    void itemComMovimentacoesEInativado() {
        Item i = item();
        when(itemRepository.findById(7L)).thenReturn(Optional.of(i));
        when(movimentacaoRepository.existsByItemId(7L)).thenReturn(true);

        ExclusaoResponse r = itemService().excluir(7L);

        assertThat(r.acao()).isEqualTo("INATIVADO");
        assertThat(i.isAtivo()).isFalse();
        verify(itemRepository, never()).delete(any(Item.class));
    }

    @Test
    @DisplayName("item sem movimentações é excluído de fato")
    void itemSemMovimentacoesEExcluido() {
        Item i = item();
        when(itemRepository.findById(7L)).thenReturn(Optional.of(i));
        when(movimentacaoRepository.existsByItemId(7L)).thenReturn(false);

        ExclusaoResponse r = itemService().excluir(7L);

        assertThat(r.acao()).isEqualTo("EXCLUIDO");
        verify(itemRepository).delete(i);
    }
}
