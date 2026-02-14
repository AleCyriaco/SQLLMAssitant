package com.sqllm.db;

import com.sqllm.model.ColumnInfo;
import com.sqllm.model.SampleResult;
import com.sqllm.model.TableInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Executes Oracle introspection queries.
 * All table/schema identifiers are validated through SafeIdentifier before use.
 * Bind variables are used wherever possible; identifiers in FROM/JOIN clauses
 * use SafeIdentifier.validate() + SafeIdentifier.quote() for safety.
 */
public final class OracleQueries {

    private static final Logger LOG = LoggerFactory.getLogger(OracleQueries.class);

    // --- Static SQL templates ---

    private static final String SQL_SCHEMAS =
            "SELECT DISTINCT owner FROM all_tables ORDER BY owner";

    private static final String SQL_TABLES =
            "SELECT t.table_name, c.comments, t.num_rows " +
            "FROM all_tables t " +
            "LEFT JOIN all_tab_comments c " +
            "  ON c.owner = t.owner AND c.table_name = t.table_name AND c.table_type = 'TABLE' " +
            "WHERE t.owner = ? " +
            "ORDER BY t.table_name";

    private static final String SQL_COLUMNS =
            "SELECT tc.column_name, tc.data_type, tc.data_length, tc.data_precision, tc.data_scale, " +
            "       tc.nullable, " +
            "       cs.num_distinct, cs.num_nulls, cs.density, " +
            "       cc.comments " +
            "FROM all_tab_columns tc " +
            "LEFT JOIN all_col_comments cc " +
            "  ON cc.owner = tc.owner AND cc.table_name = tc.table_name AND cc.column_name = tc.column_name " +
            "LEFT JOIN all_tab_col_statistics cs " +
            "  ON cs.owner = tc.owner AND cs.table_name = tc.table_name AND cs.column_name = tc.column_name " +
            "WHERE tc.owner = ? AND tc.table_name = ? " +
            "ORDER BY tc.column_id";

    private static final String SQL_CONSTRAINTS =
            "SELECT c.constraint_name, c.constraint_type, c.status, " +
            "       cc.column_name, cc.position, c.r_constraint_name " +
            "FROM all_constraints c " +
            "JOIN all_cons_columns cc " +
            "  ON cc.owner = c.owner AND cc.constraint_name = c.constraint_name AND cc.table_name = c.table_name " +
            "WHERE c.owner = ? AND c.table_name = ? " +
            "ORDER BY c.constraint_name, cc.position";

    private OracleQueries() {
        // utility class
    }

    /**
     * Returns a list of schema (owner) names.
     */
    public static List<String> getSchemas(Connection conn) throws SQLException {
        List<String> schemas = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(SQL_SCHEMAS);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                schemas.add(rs.getString("OWNER"));
            }
        }
        return schemas;
    }

    /**
     * Returns tables with comments and row counts for the given schema.
     */
    public static List<TableInfo> getTables(Connection conn, String schema) throws SQLException {
        SafeIdentifier.validate(schema);
        List<TableInfo> tables = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(SQL_TABLES)) {
            ps.setString(1, schema.toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    TableInfo ti = new TableInfo();
                    ti.setTableName(rs.getString("TABLE_NAME"));
                    ti.setComments(rs.getString("COMMENTS"));
                    long numRows = rs.getLong("NUM_ROWS");
                    ti.setRowCount(rs.wasNull() ? -1 : numRows);
                    tables.add(ti);
                }
            }
        }
        return tables;
    }

    /**
     * Returns column metadata including statistics and comments.
     */
    public static List<ColumnInfo> getColumns(Connection conn, String schema, String table) throws SQLException {
        SafeIdentifier.validate(schema);
        SafeIdentifier.validate(table);
        List<ColumnInfo> columns = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(SQL_COLUMNS)) {
            ps.setString(1, schema.toUpperCase());
            ps.setString(2, table.toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    ColumnInfo ci = new ColumnInfo();
                    ci.setColumnName(rs.getString("COLUMN_NAME"));
                    ci.setDataType(rs.getString("DATA_TYPE"));
                    ci.setDataLength(rs.getInt("DATA_LENGTH"));

                    int precision = rs.getInt("DATA_PRECISION");
                    ci.setDataPrecision(rs.wasNull() ? null : precision);

                    int scale = rs.getInt("DATA_SCALE");
                    ci.setDataScale(rs.wasNull() ? null : scale);

                    ci.setNullable(rs.getString("NULLABLE"));

                    long numDistinct = rs.getLong("NUM_DISTINCT");
                    ci.setNumDistinct(rs.wasNull() ? null : numDistinct);

                    long numNulls = rs.getLong("NUM_NULLS");
                    ci.setNumNulls(rs.wasNull() ? null : numNulls);

                    double density = rs.getDouble("DENSITY");
                    ci.setDensity(rs.wasNull() ? null : density);

                    ci.setComments(rs.getString("COMMENTS"));
                    columns.add(ci);
                }
            }
        }
        return columns;
    }

    /**
     * Returns constraint information for a table. Best-effort: catches exceptions gracefully.
     */
    public static List<Map<String, Object>> getConstraints(Connection conn, String schema, String table) {
        SafeIdentifier.validate(schema);
        SafeIdentifier.validate(table);
        List<Map<String, Object>> constraints = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(SQL_CONSTRAINTS)) {
            ps.setString(1, schema.toUpperCase());
            ps.setString(2, table.toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("constraintName", rs.getString("CONSTRAINT_NAME"));
                    row.put("constraintType", rs.getString("CONSTRAINT_TYPE"));
                    row.put("status", rs.getString("STATUS"));
                    row.put("columnName", rs.getString("COLUMN_NAME"));
                    int pos = rs.getInt("POSITION");
                    row.put("position", rs.wasNull() ? null : pos);
                    row.put("rConstraintName", rs.getString("R_CONSTRAINT_NAME"));
                    constraints.add(row);
                }
            }
        } catch (SQLException e) {
            LOG.warn("Could not retrieve constraints for {}.{}: {}", schema, table, e.getMessage());
            Map<String, Object> errorRow = new LinkedHashMap<>();
            errorRow.put("error", "Could not retrieve constraints: " + e.getMessage());
            constraints.add(errorRow);
        }
        return constraints;
    }

    /**
     * Performs a sample-based join analysis between two columns across two tables.
     *
     * Steps:
     * 1. Sample N rows from table A's column
     * 2. Sample N distinct values from table B's column
     * 3. LEFT JOIN to compute coverage/orphan rates
     * 4. GROUP BY to estimate fan-out
     *
     * @param conn           database connection
     * @param schemaA        schema of table A
     * @param tableA         table A name
     * @param colA           column from table A
     * @param schemaB        schema of table B
     * @param tableB         table B name
     * @param colB           column from table B
     * @param sampleSize     number of rows to sample
     * @param timeoutSeconds query timeout in seconds
     * @return SampleResult with coverage and fan-out statistics
     */
    public static SampleResult sampleMatch(Connection conn,
                                           String schemaA, String tableA, String colA,
                                           String schemaB, String tableB, String colB,
                                           int sampleSize, int timeoutSeconds) throws SQLException {
        // Validate all identifiers
        String qSchemaA = SafeIdentifier.quote(schemaA);
        String qTableA = SafeIdentifier.quote(tableA);
        String qColA = SafeIdentifier.quote(colA);
        String qSchemaB = SafeIdentifier.quote(schemaB);
        String qTableB = SafeIdentifier.quote(tableB);
        String qColB = SafeIdentifier.quote(colB);

        String fqTableA = qSchemaA + "." + qTableA;
        String fqTableB = qSchemaB + "." + qTableB;

        SampleResult result = new SampleResult();
        result.setSampleSize(sampleSize);
        StringBuilder notes = new StringBuilder();

        // --- Step 1: Coverage A -> B ---
        // Sample from A, check how many exist in B
        String sqlCoverageAtoB =
                "SELECT COUNT(*) AS total_sampled, " +
                "       SUM(CASE WHEN b_val IS NOT NULL THEN 1 ELSE 0 END) AS matched, " +
                "       SUM(CASE WHEN b_val IS NULL THEN 1 ELSE 0 END) AS orphaned " +
                "FROM ( " +
                "  SELECT a." + qColA + " AS a_val " +
                "  FROM " + fqTableA + " a " +
                "  WHERE a." + qColA + " IS NOT NULL " +
                "  FETCH FIRST ? ROWS ONLY " +
                ") sample_a " +
                "LEFT JOIN ( " +
                "  SELECT DISTINCT " + qColB + " AS b_val " +
                "  FROM " + fqTableB +
                ") b_uniq ON sample_a.a_val = b_uniq.b_val";

        try (PreparedStatement ps = conn.prepareStatement(sqlCoverageAtoB)) {
            ps.setQueryTimeout(timeoutSeconds);
            ps.setInt(1, sampleSize);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    int totalSampled = rs.getInt("TOTAL_SAMPLED");
                    int matched = rs.getInt("MATCHED");
                    int orphaned = rs.getInt("ORPHANED");
                    result.setCoverageAtoB(totalSampled > 0 ? (double) matched / totalSampled : 0.0);
                    result.setOrphanRateA(totalSampled > 0 ? (double) orphaned / totalSampled : 0.0);
                }
            }
        }

        // --- Step 2: Coverage B -> A ---
        // Sample from B, check how many exist in A
        String sqlCoverageBtoA =
                "SELECT COUNT(*) AS total_sampled, " +
                "       SUM(CASE WHEN a_val IS NOT NULL THEN 1 ELSE 0 END) AS matched, " +
                "       SUM(CASE WHEN a_val IS NULL THEN 1 ELSE 0 END) AS orphaned " +
                "FROM ( " +
                "  SELECT b." + qColB + " AS b_val " +
                "  FROM " + fqTableB + " b " +
                "  WHERE b." + qColB + " IS NOT NULL " +
                "  FETCH FIRST ? ROWS ONLY " +
                ") sample_b " +
                "LEFT JOIN ( " +
                "  SELECT DISTINCT " + qColA + " AS a_val " +
                "  FROM " + fqTableA +
                ") a_uniq ON sample_b.b_val = a_uniq.a_val";

        try (PreparedStatement ps = conn.prepareStatement(sqlCoverageBtoA)) {
            ps.setQueryTimeout(timeoutSeconds);
            ps.setInt(1, sampleSize);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    int totalSampled = rs.getInt("TOTAL_SAMPLED");
                    int matched = rs.getInt("MATCHED");
                    int orphaned = rs.getInt("ORPHANED");
                    result.setCoverageBtoA(totalSampled > 0 ? (double) matched / totalSampled : 0.0);
                    result.setOrphanRateB(totalSampled > 0 ? (double) orphaned / totalSampled : 0.0);
                }
            }
        }

        // --- Step 3: Fan-out estimation ---
        // For a sample of A values, count how many B rows each maps to
        String sqlFanOut =
                "SELECT AVG(cnt) AS avg_fanout, MAX(cnt) AS max_fanout " +
                "FROM ( " +
                "  SELECT sample_a.a_val, COUNT(b." + qColB + ") AS cnt " +
                "  FROM ( " +
                "    SELECT DISTINCT a." + qColA + " AS a_val " +
                "    FROM " + fqTableA + " a " +
                "    WHERE a." + qColA + " IS NOT NULL " +
                "    FETCH FIRST ? ROWS ONLY " +
                "  ) sample_a " +
                "  LEFT JOIN " + fqTableB + " b ON sample_a.a_val = b." + qColB + " " +
                "  GROUP BY sample_a.a_val " +
                ")";

        try (PreparedStatement ps = conn.prepareStatement(sqlFanOut)) {
            ps.setQueryTimeout(timeoutSeconds);
            ps.setInt(1, sampleSize);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    double avgFanout = rs.getDouble("AVG_FANOUT");
                    result.setEstimatedFanOutAvg(rs.wasNull() ? 0.0 : avgFanout);
                    double maxFanout = rs.getDouble("MAX_FANOUT");
                    result.setEstimatedFanOutMax(rs.wasNull() ? 0.0 : maxFanout);
                }
            }
        } catch (SQLException e) {
            notes.append("Fan-out estimation failed: ").append(e.getMessage()).append(". ");
            LOG.warn("Fan-out query failed: {}", e.getMessage());
        }

        if (notes.length() > 0) {
            result.setNotes(notes.toString().trim());
        }

        return result;
    }
}
