CREATE TABLE IF NOT EXISTS connections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    host TEXT NOT NULL,
    port INTEGER NOT NULL DEFAULT 1521,
    service_name TEXT NOT NULL,
    username TEXT NOT NULL,
    encrypted_password TEXT NOT NULL,
    schemas_json TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cached_tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    connection_id INTEGER NOT NULL,
    schema_name TEXT NOT NULL,
    table_name TEXT NOT NULL,
    comments TEXT,
    row_count INTEGER,
    scanned_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (connection_id) REFERENCES connections(id) ON DELETE CASCADE,
    UNIQUE(connection_id, schema_name, table_name)
);

CREATE TABLE IF NOT EXISTS cached_columns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    table_id INTEGER NOT NULL,
    column_name TEXT NOT NULL,
    data_type TEXT NOT NULL,
    data_length INTEGER,
    data_precision INTEGER,
    data_scale INTEGER,
    nullable TEXT DEFAULT 'Y',
    num_distinct INTEGER,
    num_nulls INTEGER,
    density REAL,
    comments TEXT,
    FOREIGN KEY (table_id) REFERENCES cached_tables(id) ON DELETE CASCADE,
    UNIQUE(table_id, column_name)
);

CREATE TABLE IF NOT EXISTS cached_joins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    connection_id INTEGER NOT NULL,
    schema_a TEXT NOT NULL,
    table_a TEXT NOT NULL,
    column_a TEXT NOT NULL,
    schema_b TEXT NOT NULL,
    table_b TEXT NOT NULL,
    column_b TEXT NOT NULL,
    overall_score REAL,
    safety_score REAL,
    match_score REAL,
    inferred_cardinality TEXT,
    direction TEXT,
    risk_badge TEXT,
    explanation_json TEXT,
    scanned_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (connection_id) REFERENCES connections(id) ON DELETE CASCADE
);
