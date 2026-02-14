package com.sqllm.routes;

import com.google.gson.Gson;
import com.sqllm.db.ConnectionPool;
import com.sqllm.db.OracleQueries;
import io.javalin.Javalin;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.Connection;
import java.util.List;
import java.util.Map;

public class SchemaRoutes {

    private static final Logger LOG = LoggerFactory.getLogger(SchemaRoutes.class);
    private static final Gson GSON = new Gson();

    public static void register(Javalin app) {
        app.get("/schemas", ctx -> {
            LOG.debug("GET /schemas");
            try (Connection conn = ConnectionPool.getConnection()) {
                List<String> schemas = OracleQueries.getSchemas(conn);
                ctx.json(schemas);
            } catch (Exception e) {
                LOG.error("Error fetching schemas", e);
                ctx.status(500).json(Map.of("error", e.getMessage()));
            }
        });
    }
}
