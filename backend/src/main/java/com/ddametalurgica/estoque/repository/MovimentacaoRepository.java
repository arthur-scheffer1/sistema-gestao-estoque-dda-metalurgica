package com.ddametalurgica.estoque.repository;

import com.ddametalurgica.estoque.domain.Movimentacao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDateTime;
import java.util.List;

public interface MovimentacaoRepository extends JpaRepository<Movimentacao, Long>, JpaSpecificationExecutor<Movimentacao> {

    boolean existsByItemId(Long itemId);

    boolean existsByUsuarioId(Long usuarioId);

    List<Movimentacao> findByDataHoraGreaterThanEqual(LocalDateTime inicio);

    @EntityGraph(attributePaths = {"item", "usuario"})
    List<Movimentacao> findTop5ByOrderByDataHoraDescIdDesc();

    @Override
    @EntityGraph(attributePaths = {"item", "usuario"})
    Page<Movimentacao> findAll(Specification<Movimentacao> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"item", "usuario"})
    List<Movimentacao> findAll(Specification<Movimentacao> spec, Sort sort);
}
