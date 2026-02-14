use rusqlite::Connection;
use std::path::Path;

const MIGRATION_SQL: &str = include_str!("../migrations/001_init.sql");

/// Open (or create) the SQLite database at `app_dir/sqllm.db` and run migrations.
pub fn init_db(app_dir: &Path) -> Result<Connection, String> {
    std::fs::create_dir_all(app_dir)
        .map_err(|e| format!("Failed to create app directory: {}", e))?;

    let db_path = app_dir.join("sqllm.db");
    let conn = Connection::open(&db_path)
        .map_err(|e| format!("Failed to open database at {}: {}", db_path.display(), e))?;

    // Enable WAL mode for better concurrent read performance
    conn.execute_batch("PRAGMA journal_mode=WAL;")
        .map_err(|e| format!("Failed to set WAL mode: {}", e))?;

    // Enable foreign keys
    conn.execute_batch("PRAGMA foreign_keys=ON;")
        .map_err(|e| format!("Failed to enable foreign keys: {}", e))?;

    // Run the migration script
    conn.execute_batch(MIGRATION_SQL)
        .map_err(|e| format!("Migration failed: {}", e))?;

    Ok(conn)
}
