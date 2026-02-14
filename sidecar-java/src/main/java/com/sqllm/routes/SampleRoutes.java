package com.sqllm.routes;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.sqllm.db.ConnectionPool;
import com.sqllm.db.OracleQueries;
import com.sqllm.model.SampleResult;
import io.javalin.Javalin;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.Connection;
import java.util.Map;

public class SampleRoutes {

    private static final Logger LOG = LoggerFactory.getLogger(SampleRoutes.class);
    private static final Gson GSON = new Gson();
    private static final int DEFAULT_SAMPLE_SIZE = 1000;
    private static final int DEFAULT_TIMEOUT_SECONDS = 30;

    public static void register(Javalin app) {
        app.post("/sampleMatch", ctx -> {
            LOG.debug("POST /sampleMatch");
            try {
                JsonObject body = GSON.fromJson(ctx.body(), JsonObject.class);
                String schemaA = getRequiredString(body, "schemaA");
                String tableA = getRequiredString(body, "tableA");
                String colA = getRequiredString(body, "colA");
                String schemaB = getRequiredString(body, "schemaB");
                String tableB = getRequiredString(body, "tableB");
                String colB = getRequiredString(body, "colB");

                int sampleSize = DEFAULT_SAMPLE_SIZE;
                if (body.has("sampleSize") && !body.get("sampleSize").isJsonNull()) {
                    sampleSize = body.get("sampleSize").getAsInt();
                    if (sampleSize <= 0 || sampleSize > 100_000) {
                        ctx.status(400).json(Map.of("error", "sampleSize must be between 1 and 100000"));
                        return;
                    }
                }

                try (Connection conn = ConnectionPool.getConnection()) {
                    SampleResult result = OracleQueries.sampleMatch(
                            conn, schemaA, tableA, colA, schemaB, tableB, colB,
                            sampleSize, DEFAULT_TIMEOUT_SECONDS);
                    ctx.json(result);
                }
            } catch (IllegalArgumentException e) {
                ctx.status(400).json(Map.of("error", e.getMessage()));
            } catch (Exception e) {
                LOG.error("Error in sampleMatch", e);
                ctx.status(500).json(Map.of("error", e.getMessage()));
            }
        });
    }

    private static String getRequiredString(JsonObject body, String key) {
        if (!body.has(key) || body.get(key).isJsonNull() || body.get(key).getAsString().isBlank()) {
            throw new IllegalArgumentException("Missing required field: " + key);
        }
        return body.get(key).getAsString();
    }
}
