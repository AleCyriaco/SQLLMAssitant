mod crypto;
mod db;
mod sidecar;

use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;

// ---------------------------------------------------------------------------
// Shared application state
// ---------------------------------------------------------------------------

pub struct DbState(pub Mutex<Connection>);
pub struct SidecarState(pub Mutex<sidecar::SidecarManager>);

// ---------------------------------------------------------------------------
// Data models
// ---------------------------------------------------------------------------

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ConnectionInfo {
    pub id: Option<i64>,
    pub name: String,
    pub host: String,
    pub port: i64,
    pub service_name: String,
    pub username: String,
    pub password: Option<String>,          // plaintext, only used on input
    pub encrypted_password: Option<String>, // stored form
    pub schemas_json: Option<String>,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CachedTable {
    pub id: Option<i64>,
    pub connection_id: i64,
    pub schema_name: String,
    pub table_name: String,
    pub comments: Option<String>,
    pub row_count: Option<i64>,
    pub scanned_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CachedColumn {
    pub id: Option<i64>,
    pub table_id: i64,
    pub column_name: String,
    pub data_type: String,
    pub data_length: Option<i64>,
    pub data_precision: Option<i64>,
    pub data_scale: Option<i64>,
    pub nullable: Option<String>,
    pub num_distinct: Option<i64>,
    pub num_nulls: Option<i64>,
    pub density: Option<f64>,
    pub comments: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CachedJoin {
    pub id: Option<i64>,
    pub connection_id: i64,
    pub schema_a: String,
    pub table_a: String,
    pub column_a: String,
    pub schema_b: String,
    pub table_b: String,
    pub column_b: String,
    pub overall_score: Option<f64>,
    pub safety_score: Option<f64>,
    pub match_score: Option<f64>,
    pub inferred_cardinality: Option<String>,
    pub direction: Option<String>,
    pub risk_badge: Option<String>,
    pub explanation_json: Option<String>,
    pub scanned_at: Option<String>,
}

// ---------------------------------------------------------------------------
// Tauri commands — Connections
// ---------------------------------------------------------------------------

#[tauri::command]
fn save_connection(state: State<DbState>, conn_info: ConnectionInfo) -> Result<i64, String> {
    let password = conn_info
        .password
        .as_deref()
        .ok_or("Password is required")?;
    let encrypted = crypto::encrypt(password)?;

    let db = state.0.lock().map_err(|e| e.to_string())?;

    let schemas = conn_info.schemas_json.as_deref().unwrap_or("[]");

    if let Some(id) = conn_info.id {
        // Update existing
        db.execute(
            "UPDATE connections SET name=?1, host=?2, port=?3, service_name=?4, username=?5, \
             encrypted_password=?6, schemas_json=?7, updated_at=datetime('now') WHERE id=?8",
            rusqlite::params![
                conn_info.name,
                conn_info.host,
                conn_info.port,
                conn_info.service_name,
                conn_info.username,
                encrypted,
                schemas,
                id
            ],
        )
        .map_err(|e| format!("Failed to update connection: {}", e))?;
        Ok(id)
    } else {
        // Insert new
        db.execute(
            "INSERT INTO connections (name, host, port, service_name, username, encrypted_password, schemas_json) \
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            rusqlite::params![
                conn_info.name,
                conn_info.host,
                conn_info.port,
                conn_info.service_name,
                conn_info.username,
                encrypted,
                schemas
            ],
        )
        .map_err(|e| format!("Failed to insert connection: {}", e))?;
        Ok(db.last_insert_rowid())
    }
}

#[tauri::command]
fn get_connections(state: State<DbState>) -> Result<Vec<ConnectionInfo>, String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = db
        .prepare(
            "SELECT id, name, host, port, service_name, username, schemas_json, created_at, updated_at \
             FROM connections ORDER BY name",
        )
        .map_err(|e| format!("Query prepare failed: {}", e))?;

    let rows = stmt
        .query_map([], |row| {
            Ok(ConnectionInfo {
                id: row.get(0)?,
                name: row.get(1)?,
                host: row.get(2)?,
                port: row.get(3)?,
                service_name: row.get(4)?,
                username: row.get(5)?,
                password: None,
                encrypted_password: None, // never expose
                schemas_json: row.get(6)?,
                created_at: row.get(7)?,
                updated_at: row.get(8)?,
            })
        })
        .map_err(|e| format!("Query failed: {}", e))?;

    let mut results = Vec::new();
    for row in rows {
        results.push(row.map_err(|e| format!("Row read failed: {}", e))?);
    }
    Ok(results)
}

#[tauri::command]
fn delete_connection(state: State<DbState>, id: i64) -> Result<(), String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    db.execute("DELETE FROM connections WHERE id=?1", rusqlite::params![id])
        .map_err(|e| format!("Delete failed: {}", e))?;
    Ok(())
}

#[tauri::command]
fn get_connection_password(state: State<DbState>, id: i64) -> Result<String, String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    let encrypted: String = db
        .query_row(
            "SELECT encrypted_password FROM connections WHERE id=?1",
            rusqlite::params![id],
            |row| row.get(0),
        )
        .map_err(|e| format!("Connection not found: {}", e))?;
    crypto::decrypt(&encrypted)
}

// ---------------------------------------------------------------------------
// Tauri commands — Sidecar
// ---------------------------------------------------------------------------

#[tauri::command]
fn start_sidecar(
    state: State<SidecarState>,
    java_path: String,
    jar_path: String,
    port: u16,
) -> Result<(), String> {
    let mut mgr = state.0.lock().map_err(|e| e.to_string())?;
    mgr.start(&java_path, &jar_path, port)
}

#[tauri::command]
fn stop_sidecar(state: State<SidecarState>) -> Result<(), String> {
    let mut mgr = state.0.lock().map_err(|e| e.to_string())?;
    mgr.stop()
}

#[tauri::command]
fn sidecar_health(port: u16) -> bool {
    sidecar::SidecarManager::health_check(port)
}

// ---------------------------------------------------------------------------
// Tauri commands — Cached Tables
// ---------------------------------------------------------------------------

#[tauri::command]
fn get_cached_tables(state: State<DbState>, connection_id: i64) -> Result<Vec<CachedTable>, String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = db
        .prepare(
            "SELECT id, connection_id, schema_name, table_name, comments, row_count, scanned_at \
             FROM cached_tables WHERE connection_id=?1 ORDER BY schema_name, table_name",
        )
        .map_err(|e| format!("Query prepare failed: {}", e))?;

    let rows = stmt
        .query_map(rusqlite::params![connection_id], |row| {
            Ok(CachedTable {
                id: row.get(0)?,
                connection_id: row.get(1)?,
                schema_name: row.get(2)?,
                table_name: row.get(3)?,
                comments: row.get(4)?,
                row_count: row.get(5)?,
                scanned_at: row.get(6)?,
            })
        })
        .map_err(|e| format!("Query failed: {}", e))?;

    let mut results = Vec::new();
    for row in rows {
        results.push(row.map_err(|e| format!("Row read failed: {}", e))?);
    }
    Ok(results)
}

#[tauri::command]
fn save_cached_tables(state: State<DbState>, tables: Vec<CachedTable>) -> Result<(), String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    for t in &tables {
        db.execute(
            "INSERT INTO cached_tables (connection_id, schema_name, table_name, comments, row_count, scanned_at) \
             VALUES (?1, ?2, ?3, ?4, ?5, datetime('now')) \
             ON CONFLICT(connection_id, schema_name, table_name) \
             DO UPDATE SET comments=excluded.comments, row_count=excluded.row_count, scanned_at=excluded.scanned_at",
            rusqlite::params![t.connection_id, t.schema_name, t.table_name, t.comments, t.row_count],
        )
        .map_err(|e| format!("Insert/update cached_tables failed: {}", e))?;
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// Tauri commands — Cached Columns
// ---------------------------------------------------------------------------

#[tauri::command]
fn get_cached_columns(state: State<DbState>, table_id: i64) -> Result<Vec<CachedColumn>, String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = db
        .prepare(
            "SELECT id, table_id, column_name, data_type, data_length, data_precision, \
             data_scale, nullable, num_distinct, num_nulls, density, comments \
             FROM cached_columns WHERE table_id=?1 ORDER BY column_name",
        )
        .map_err(|e| format!("Query prepare failed: {}", e))?;

    let rows = stmt
        .query_map(rusqlite::params![table_id], |row| {
            Ok(CachedColumn {
                id: row.get(0)?,
                table_id: row.get(1)?,
                column_name: row.get(2)?,
                data_type: row.get(3)?,
                data_length: row.get(4)?,
                data_precision: row.get(5)?,
                data_scale: row.get(6)?,
                nullable: row.get(7)?,
                num_distinct: row.get(8)?,
                num_nulls: row.get(9)?,
                density: row.get(10)?,
                comments: row.get(11)?,
            })
        })
        .map_err(|e| format!("Query failed: {}", e))?;

    let mut results = Vec::new();
    for row in rows {
        results.push(row.map_err(|e| format!("Row read failed: {}", e))?);
    }
    Ok(results)
}

#[tauri::command]
fn save_cached_columns(state: State<DbState>, columns: Vec<CachedColumn>) -> Result<(), String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    for c in &columns {
        db.execute(
            "INSERT INTO cached_columns (table_id, column_name, data_type, data_length, data_precision, \
             data_scale, nullable, num_distinct, num_nulls, density, comments) \
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11) \
             ON CONFLICT(table_id, column_name) \
             DO UPDATE SET data_type=excluded.data_type, data_length=excluded.data_length, \
             data_precision=excluded.data_precision, data_scale=excluded.data_scale, \
             nullable=excluded.nullable, num_distinct=excluded.num_distinct, \
             num_nulls=excluded.num_nulls, density=excluded.density, comments=excluded.comments",
            rusqlite::params![
                c.table_id,
                c.column_name,
                c.data_type,
                c.data_length,
                c.data_precision,
                c.data_scale,
                c.nullable,
                c.num_distinct,
                c.num_nulls,
                c.density,
                c.comments
            ],
        )
        .map_err(|e| format!("Insert/update cached_columns failed: {}", e))?;
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// Tauri commands — Cached Joins
// ---------------------------------------------------------------------------

#[tauri::command]
fn get_cached_joins(state: State<DbState>, connection_id: i64) -> Result<Vec<CachedJoin>, String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    let mut stmt = db
        .prepare(
            "SELECT id, connection_id, schema_a, table_a, column_a, schema_b, table_b, column_b, \
             overall_score, safety_score, match_score, inferred_cardinality, direction, \
             risk_badge, explanation_json, scanned_at \
             FROM cached_joins WHERE connection_id=?1 ORDER BY overall_score DESC",
        )
        .map_err(|e| format!("Query prepare failed: {}", e))?;

    let rows = stmt
        .query_map(rusqlite::params![connection_id], |row| {
            Ok(CachedJoin {
                id: row.get(0)?,
                connection_id: row.get(1)?,
                schema_a: row.get(2)?,
                table_a: row.get(3)?,
                column_a: row.get(4)?,
                schema_b: row.get(5)?,
                table_b: row.get(6)?,
                column_b: row.get(7)?,
                overall_score: row.get(8)?,
                safety_score: row.get(9)?,
                match_score: row.get(10)?,
                inferred_cardinality: row.get(11)?,
                direction: row.get(12)?,
                risk_badge: row.get(13)?,
                explanation_json: row.get(14)?,
                scanned_at: row.get(15)?,
            })
        })
        .map_err(|e| format!("Query failed: {}", e))?;

    let mut results = Vec::new();
    for row in rows {
        results.push(row.map_err(|e| format!("Row read failed: {}", e))?);
    }
    Ok(results)
}

#[tauri::command]
fn save_cached_joins(state: State<DbState>, joins: Vec<CachedJoin>) -> Result<(), String> {
    let db = state.0.lock().map_err(|e| e.to_string())?;
    for j in &joins {
        db.execute(
            "INSERT INTO cached_joins (connection_id, schema_a, table_a, column_a, schema_b, table_b, \
             column_b, overall_score, safety_score, match_score, inferred_cardinality, direction, \
             risk_badge, explanation_json, scanned_at) \
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, datetime('now'))",
            rusqlite::params![
                j.connection_id,
                j.schema_a,
                j.table_a,
                j.column_a,
                j.schema_b,
                j.table_b,
                j.column_b,
                j.overall_score,
                j.safety_score,
                j.match_score,
                j.inferred_cardinality,
                j.direction,
                j.risk_badge,
                j.explanation_json
            ],
        )
        .map_err(|e| format!("Insert cached_joins failed: {}", e))?;
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// App entry point
// ---------------------------------------------------------------------------

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Resolve application data directory
    let app_dir = dirs::data_local_dir()
        .unwrap_or_else(|| std::path::PathBuf::from("."))
        .join("sql-lm-assistant");

    let conn = db::init_db(&app_dir).expect("Failed to initialize database");

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(DbState(Mutex::new(conn)))
        .manage(SidecarState(Mutex::new(sidecar::SidecarManager::new())))
        .invoke_handler(tauri::generate_handler![
            save_connection,
            get_connections,
            delete_connection,
            get_connection_password,
            start_sidecar,
            stop_sidecar,
            sidecar_health,
            get_cached_tables,
            save_cached_tables,
            get_cached_columns,
            save_cached_columns,
            get_cached_joins,
            save_cached_joins,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
