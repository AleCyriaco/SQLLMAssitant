package com.sqllm.routes;

import com.sqllm.db.ConnectionPool;
import com.sqllm.db.OracleQueries;
import com.sqllm.model.ColumnInfo;
import io.javalin.Javalin;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.Connection;
import java.util.List;
import java.util.Map;

public class ColumnRoutes {

    private static final Logger LOG = LoggerFactory.getLogger(ColumnRoutes.class);

    public static void register(Javalin app) {
        app.get("/columns", ctx -> {
            String schema = ctx.queryParam("schema");
            String table = ctx.queryParam("table");
            if (schema == null || schema.isBlank() || table == null || table.isBlank()) {
                ctx.status(400).json(Map.of("error", "Missing required query parameters: schema, table"));
                return;
            }
            LOG.debug("GET /columns?schema={}&table={}", schema, table);
            try (Connection conn = ConnectionPool.getConnection()) {
                List<ColumnInfo> columns = OracleQueries.getColumns(conn, schema, table);
                ctx.json(columns);
            } catch (IllegalArgumentException e) {
                ctx.status(400).json(Map.of("error", e.getMessage()));
            } catch (Exception e) {
                LOG.error("Error fetching columns for {}.{}", schema, table, e);
                ctx.status(500).json(Map.of("error", e.getMessage()));
            }
        });
    }
}
