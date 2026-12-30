package com.emergencyqr.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** The first version of profile_photos used PostgreSQL large objects (oid); this converts it to bytea, keeping photos. */
@Component
public class PhotoColumnMigration implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(PhotoColumnMigration.class);

    private final JdbcTemplate jdbc;

    public PhotoColumnMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        Integer oldColumns = jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.columns
                WHERE table_name = 'profile_photos' AND column_name = 'photo_data' AND data_type = 'oid'
                """, Integer.class);
        if (oldColumns != null && oldColumns > 0) {
            jdbc.execute("ALTER TABLE profile_photos ALTER COLUMN photo_data TYPE bytea USING lo_get(photo_data)");
            log.info("Converted profile_photos.photo_data to bytea");
        }
    }
}
