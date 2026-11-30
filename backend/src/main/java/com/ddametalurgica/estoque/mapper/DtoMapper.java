package com.ddametalurgica.estoque.mapper;

import com.ddametalurgica.estoque.domain.Fornecedor;
import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.Movimentacao;
import com.ddametalurgica.estoque.domain.Usuario;
import com.ddametalurgica.estoque.dto.FornecedorDtos.FornecedorResponse;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemOpcao;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoResponse;
import com.ddametalurgica.estoque.dto.UsuarioDtos.UsuarioResponse;

/** Conversões entidade → DTO. Nunca expomos entidades JPA na API. */
public final class DtoMapper {

    private DtoMapper() {
    }

    public static ItemResponse item(Item i) {
        Fornecedor f = i.getFornecedor();
        return new ItemResponse(
                i.getId(), i.getCodigo(), i.getNome(), vazio(i.getDescricao()), i.getCategoria(), i.getTipo(),
                f.getId(), f.getNome(), i.getQuantidade(), i.getEstoqueMinimo(), i.getSituacao(),
                Math.max(0, i.getQuantidade() - i.getEstoqueMinimo()),
                Math.max(0, i.getEstoqueMinimo() - i.getQuantidade()),
                i.isAtivo());
    }

    public static ItemOpcao itemOpcao(Item i) {
        return new ItemOpcao(i.getId(), i.getCodigo(), i.getNome(), i.getQuantidade(), i.getEstoqueMinimo());
    }

    public static FornecedorResponse fornecedor(Fornecedor f, long totalItens) {
        return new FornecedorResponse(
                f.getId(), f.getNome(), mascaraCnpj(f.getCnpj()), vazio(f.getContato()), vazio(f.getEmail()),
                vazio(f.getTelefone()), vazio(f.getCidade()), vazio(f.getUf()), totalItens);
    }

    public static MovimentacaoResponse movimentacao(Movimentacao m) {
        Item i = m.getItem();
        Usuario u = m.getUsuario();
        return new MovimentacaoResponse(
                m.getId(), i.getId(), i.getCodigo(), i.getNome(), m.getTipo(), m.getQuantidade(), m.getDataHora(),
                u.getId(), u.getNome(), m.getSaldoAntes(), m.getSaldoDepois(), m.getObservacao());
    }

    public static UsuarioResponse usuario(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getNome(), u.getEmail(), u.getPerfil(), u.getStatus());
    }

    public static String mascaraCnpj(String digitos) {
        if (digitos == null || digitos.length() != 14) {
            return vazio(digitos);
        }
        return digitos.substring(0, 2) + "." + digitos.substring(2, 5) + "." + digitos.substring(5, 8)
                + "/" + digitos.substring(8, 12) + "-" + digitos.substring(12);
    }

    private static String vazio(String s) {
        return s == null ? "" : s;
    }
}
