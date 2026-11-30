package com.ddametalurgica.estoque;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class EstoqueApplication {

    public static void main(String[] args) {
        // RN06: fuso do sistema.
        TimeZone.setDefault(TimeZone.getTimeZone("America/Sao_Paulo"));
        SpringApplication.run(EstoqueApplication.class, args);
    }
}
