package com.sqllm.db;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.Connection;
import java.sql.SQLException;

/**
 * Manages a HikariCP connection pool for Oracle database connections.
 */
public class ConnectionPool {

    private static final Logger LOG = LoggerFactory.getLogger(ConnectionPool.class);
    private static HikariDataSource dataSource;

    private ConnectionPool() {
        // utility class
    }

    /**
     * Initializes the connection pool with the given Oracle connection parameters.
     *
     * @param host        the database host
     * @param port        the database port
     * @param serviceName the Oracle service name
     * @param user        the database username
     * @param password    the database password
     */
    public static synchronized void init(String host, int port, String serviceName, String user, String password) {
        if (dataSource != null && !dataSource.isClosed()) {
            LOG.info("Closing existing connection pool before re-initializing");
            dataSource.close();
        }

        String jdbcUrl = String.format("jdbc:oracle:thin:@//%s:%d/%s", host, port, serviceName);
        LOG.info("Initializing connection pool: {}", jdbcUrl);

        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(jdbcUrl);
        config.setUsername(user);
        config.setPassword(password);
        config.setMaximumPoolSize(5);
        config.setConnectionTimeout(30_000);
        config.setConnectionTestQuery("SELECT 1 FROM DUAL");
        config.setPoolName("sqllm-pool");

        // Oracle-specific optimizations
        config.addDataSourceProperty("oracle.jdbc.ReadTimeout", "60000");
        config.addDataSourceProperty("oracle.net.CONNECT_TIMEOUT", "10000");

        dataSource = new HikariDataSource(config);
        LOG.info("Connection pool initialized successfully");
    }

    /**
     * Returns a pooled connection.
     *
     * @return a Connection from the pool
     * @throws SQLException if the pool is not initialized or a connection cannot be obtained
     */
    public static Connection getConnection() throws SQLException {
        if (dataSource == null || dataSource.isClosed()) {
            throw new SQLException("Connection pool is not initialized. Call /connect first.");
        }
        return dataSource.getConnection();
    }

    /**
     * Shuts down the connection pool.
     */
    public static synchronized void close() {
        if (dataSource != null && !dataSource.isClosed()) {
            LOG.info("Shutting down connection pool");
            dataSource.close();
            dataSource = null;
        }
    }

    /**
     * Returns true if the pool is initialized and not closed.
     */
    public static boolean isInitialized() {
        return dataSource != null && !dataSource.isClosed();
    }
}
