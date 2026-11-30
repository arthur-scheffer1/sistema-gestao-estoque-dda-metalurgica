package com.ddametalurgica.estoque.repository;

import com.ddametalurgica.estoque.domain.Item;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long>, JpaSpecificationExecutor<Item> {

    boolean existsByCodigo(String codigo);

    boolean existsByCodigoAndIdNot(String codigo, Long id);

    long countByFornecedorId(Long fornecedorId);

    @EntityGraph(attributePaths = "fornecedor")
    Optional<Item> findComFornecedorById(Long id);

    /** RN02: lock pessimista para que duas movimentações simultâneas não leiam o mesmo saldo. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Item i where i.id = :id")
    Optional<Item> findByIdParaAtualizar(@Param("id") Long id);

    List<Item> findByAtivoTrueOrderByCodigoAsc();

    @EntityGraph(attributePaths = "fornecedor")
    List<Item> findByAtivoTrue();

    @Override
    @EntityGraph(attributePaths = "fornecedor")
    Page<Item> findAll(Specification<Item> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "fornecedor")
    List<Item> findAll(Specification<Item> spec, Sort sort);
}
