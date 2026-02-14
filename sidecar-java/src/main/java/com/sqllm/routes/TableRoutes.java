package com.sqllm.routes;

import com.sqllm.db.ConnectionPool;
import com.sqllm.db.OracleQueries;
import com.sqllm.model.TableInfo;
import io.javalin.Javalin;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.Connection;
import java.util.List;
import java.util.Map;

public class TableRoutes {

    private static final Logger LOG = LoggerFactory.getLogger(TableRoutes.class);

    public static void register(Javalin app) {
        app.get("/tables", ctx -> {
            String schema = ctx.queryParam("schema");
            if (schema == null || schema.isBlank()) {
                ctx.status(400).json(Map.of("error", "Missing required query parameter: schema"));
                return;
            }
            LOG.debug("GET /tables?schema={}", schema);
            try (Connection conn = ConnectionPool.getConnection()) {
                List<TableInfo> tables = OracleQueries.getTables(conn, schema);
                ctx.json(tables);
            } catch (IllegalArgumentException e) {
                ctx.status(400).json(Map.of("error", e.getMessage()));
            } catch (Exception e) {
                LOG.error("Error fetching tables for schema {}", schema, e);
                ctx.status(500).json(Map.of("error", e.getMessage()));
            }
        });
    }
}
