package com.shelfshare.backend;

import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@ConfigurationPropertiesScan
//Entry Point to backend
@SpringBootApplication
public class ShelfshareBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(ShelfshareBackendApplication.class, args);
	}

}
