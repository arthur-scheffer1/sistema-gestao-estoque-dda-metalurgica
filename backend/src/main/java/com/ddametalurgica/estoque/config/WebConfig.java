package com.ddametalurgica.estoque.config;

import com.ddametalurgica.estoque.domain.Categoria;
import com.ddametalurgica.estoque.domain.Perfil;
import com.ddametalurgica.estoque.domain.Situacao;
import com.ddametalurgica.estoque.domain.StatusUsuario;
import com.ddametalurgica.estoque.domain.TipoItem;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.time.Clock;
import java.time.ZoneId;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    public static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    /** Relógio injetável (RN06) — facilita testar "data no futuro". */
    @Bean
    Clock clock() {
        return Clock.system(FUSO);
    }

    /** Query params aceitam o rótulo do protótipo ("Crítico", "Saída") ou o nome (CRITICO, SAIDA). */
    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addConverter(String.class, Categoria.class, Categoria::de);
        registry.addConverter(String.class, TipoItem.class, TipoItem::de);
        registry.addConverter(String.class, TipoMovimentacao.class, TipoMovimentacao::de);
        registry.addConverter(String.class, Perfil.class, Perfil::de);
        registry.addConverter(String.class, StatusUsuario.class, StatusUsuario::de);
        registry.addConverter(String.class, Situacao.class, Situacao::de);
    }
}
