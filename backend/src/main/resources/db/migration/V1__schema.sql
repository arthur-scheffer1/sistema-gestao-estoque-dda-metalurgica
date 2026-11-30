-- Sistema de Gestão de Estoque — DDA Metalúrgica
-- Schema inicial conforme docs/modelo-de-dados.md.
-- Datas em DATETIME no fuso America/Sao_Paulo.

CREATE TABLE fornecedor (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    nome          VARCHAR(150) NOT NULL,
    cnpj          CHAR(14)     NOT NULL,
    contato       VARCHAR(100),
    email         VARCHAR(150),
    telefone      VARCHAR(20),
    cidade        VARCHAR(100),
    uf            CHAR(2),
    criado_em     DATETIME     NOT NULL,
    atualizado_em DATETIME     NOT NULL,
    CONSTRAINT pk_fornecedor PRIMARY KEY (id),
    CONSTRAINT uk_fornecedor_cnpj UNIQUE (cnpj)
);

CREATE TABLE item (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    codigo         VARCHAR(40)  NOT NULL,
    nome           VARCHAR(150) NOT NULL,
    descricao      VARCHAR(500),
    categoria      VARCHAR(30)  NOT NULL,
    tipo           VARCHAR(20)  NOT NULL,
    fornecedor_id  BIGINT       NOT NULL,
    quantidade     INT          NOT NULL DEFAULT 0,
    estoque_minimo INT          NOT NULL DEFAULT 0,
    ativo          BOOLEAN      NOT NULL DEFAULT TRUE,
    criado_em      DATETIME     NOT NULL,
    atualizado_em  DATETIME     NOT NULL,
    CONSTRAINT pk_item PRIMARY KEY (id),
    CONSTRAINT uk_item_codigo UNIQUE (codigo),
    CONSTRAINT fk_item_fornecedor FOREIGN KEY (fornecedor_id) REFERENCES fornecedor (id) ON DELETE RESTRICT,
    CONSTRAINT ck_item_quantidade CHECK (quantidade >= 0),
    CONSTRAINT ck_item_estoque_minimo CHECK (estoque_minimo >= 0)
);

CREATE TABLE usuario (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    nome          VARCHAR(120) NOT NULL,
    email         VARCHAR(150) NOT NULL,
    senha_hash    VARCHAR(100) NOT NULL,
    perfil        VARCHAR(20)  NOT NULL,
    status        VARCHAR(10)  NOT NULL,
    criado_em     DATETIME     NOT NULL,
    atualizado_em DATETIME     NOT NULL,
    CONSTRAINT pk_usuario PRIMARY KEY (id),
    CONSTRAINT uk_usuario_email UNIQUE (email)
);

CREATE TABLE movimentacao (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    item_id      BIGINT       NOT NULL,
    tipo         VARCHAR(10)  NOT NULL,
    quantidade   INT          NOT NULL,
    data_hora    DATETIME     NOT NULL,
    usuario_id   BIGINT       NOT NULL,
    saldo_antes  INT          NOT NULL,
    saldo_depois INT          NOT NULL,
    observacao   VARCHAR(255),
    criado_em    DATETIME     NOT NULL,
    CONSTRAINT pk_movimentacao PRIMARY KEY (id),
    CONSTRAINT fk_movimentacao_item FOREIGN KEY (item_id) REFERENCES item (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movimentacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE RESTRICT,
    CONSTRAINT ck_movimentacao_quantidade CHECK (quantidade > 0),
    CONSTRAINT ck_movimentacao_saldo CHECK (saldo_depois >= 0)
);

CREATE INDEX idx_movimentacao_data_hora ON movimentacao (data_hora);
CREATE INDEX idx_movimentacao_item_data ON movimentacao (item_id, data_hora);
CREATE INDEX idx_movimentacao_usuario ON movimentacao (usuario_id);
CREATE INDEX idx_item_categoria ON item (categoria);
CREATE INDEX idx_item_fornecedor ON item (fornecedor_id);
