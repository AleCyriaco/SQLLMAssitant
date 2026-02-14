package com.sqllm;

import com.google.gson.Gson;
import com.sqllm.db.ConnectionPool;
import com.sqllm.model.ConnectionConfig;
import com.sqllm.routes.*;
import io.javalin.Javalin;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Map;

/**
 * Main entry point for the SQL LM Assistant Java sidecar.
 * Starts a Javalin HTTP server and registers all routes.
 */
public class App {

    private static final Logger LOG = LoggerFactory.getLogger(App.class);
    private static final Gson GSON = new Gson();
    private static final int DEFAULT_PORT = 17543;

    public static void main(String[] args) {
        int port = DEFAULT_PORT;
        String host = null;

        // Parse CLI args
        for (int i = 0; i < args.length; i++) {
            switch (args[i]) {
                case "--port":
                    if (i + 1 < args.length) {
                        port = Integer.parseInt(args[++i]);
                    }
                    break;
                case "--host":
                    if (i + 1 < args.length) {
                        host = args[++i];
                    }
                    break;
                default:
                    LOG.warn("Unknown argument: {}", args[i]);
                    break;
            }
        }

        final String startupHost = host;

        Javalin app = Javalin.create(config -> {
            config.bundledPlugins.enableCors(cors -> {
                cors.addRule(rule -> {
                    rule.allowHost("http://localhost", "http://127.0.0.1");
                    rule.allowCredentials = false;
                });
            });
            config.showJavalinBanner = false;
        });

        // --- Health endpoint ---
        app.get("/health", ctx -> ctx.json(Map.of("status", "ok")));

        // --- Connect endpoint ---
        app.post("/connect", ctx -> {
            LOG.info("POST /connect");
            try {
                ConnectionConfig cfg = GSON.fromJson(ctx.body(), ConnectionConfig.class);
                if (cfg.getHost() == null || cfg.getHost().isBlank()) {
                    ctx.status(400).json(Map.of("error", "host is required"));
                    return;
                }
                if (cfg.getPort() <= 0) {
                    ctx.status(400).json(Map.of("error", "port must be positive"));
                    return;
                }
                if (cfg.getServiceName() == null || cfg.getServiceName().isBlank()) {
                    ctx.status(400).json(Map.of("error", "serviceName is required"));
                    return;
                }
                if (cfg.getUsername() == null || cfg.getUsername().isBlank()) {
                    ctx.status(400).json(Map.of("error", "username is required"));
                    return;
                }
                if (cfg.getPassword() == null || cfg.getPassword().isBlank()) {
                    ctx.status(400).json(Map.of("error", "password is required"));
                    return;
                }

                ConnectionPool.init(cfg.getHost(), cfg.getPort(), cfg.getServiceName(),
                        cfg.getUsername(), cfg.getPassword());

                // Test the connection
                try (var conn = ConnectionPool.getConnection()) {
                    try (var ps = conn.prepareStatement("SELECT 1 FROM DUAL");
                         var rs = ps.executeQuery()) {
                        rs.next();
                    }
                }

                ctx.json(Map.of("status", "connected",
                        "message", "Connection pool initialized and tested successfully"));
            } catch (Exception e) {
                LOG.error("Connection failed", e);
                ctx.status(500).json(Map.of("error", "Connection failed: " + e.getMessage()));
            }
        });

        // --- Register route groups ---
        SchemaRoutes.register(app);
        TableRoutes.register(app);
        ColumnRoutes.register(app);
        StatsRoutes.register(app);
        SampleRoutes.register(app);

        // --- Shutdown hook ---
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            LOG.info("Shutdown hook triggered, closing connection pool");
            ConnectionPool.close();
        }));

        // --- Start server ---
        app.start(port);
        LOG.info("SQL LM Assistant sidecar started on port {}", port);
        if (startupHost != null) {
            LOG.info("Startup host hint: {}", startupHost);
        }
    }
}
