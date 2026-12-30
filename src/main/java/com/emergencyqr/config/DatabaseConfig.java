package com.emergencyqr.config;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.jdbc.DataSourceProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.net.URI;

/**
 * Uses the PostgreSQL database in SCANSOS_DATABASE_URL when it is set, and a local H2 file otherwise.
 * The variable takes the connection string exactly as Neon shows it: postgresql://user:password@host/db?sslmode=require
 */
@Configuration
public class DatabaseConfig {

    @Bean
    @ConfigurationProperties("spring.datasource.hikari")
    public HikariDataSource dataSource(@Value("${SCANSOS_DATABASE_URL:}") String databaseUrl,
                                       DataSourceProperties defaults) {
        if (databaseUrl.isBlank()) {
            return defaults.initializeDataSourceBuilder().type(HikariDataSource.class).build();
        }

        // The Java driver needs a jdbc: URL with the user and password passed separately
        URI uri = parse(databaseUrl.trim());
        String[] credentials = uri.getUserInfo().split(":", 2);
        String port = uri.getPort() == -1 ? "" : ":" + uri.getPort();
        String query = uri.getRawQuery() == null ? ""
                : "?" + uri.getRawQuery().replace("channel_binding=", "channelBinding=");

        HikariDataSource dataSource = new HikariDataSource();
        dataSource.setJdbcUrl("jdbc:postgresql://" + uri.getHost() + port + uri.getRawPath() + query);
        dataSource.setUsername(credentials[0]);
        dataSource.setPassword(credentials[1]);
        return dataSource;
    }

    private static URI parse(String databaseUrl) {
        URI uri = null;
        try {
            uri = URI.create(databaseUrl);
        } catch (IllegalArgumentException ignored) {
            // Reported below without the original message, which would contain the password
        }
        if (uri == null || uri.getHost() == null || uri.getUserInfo() == null || !uri.getUserInfo().contains(":")) {
            throw new IllegalStateException(
                    "SCANSOS_DATABASE_URL is not valid. Expected postgresql://user:password@host/database?sslmode=require");
        }
        return uri;
    }
}
