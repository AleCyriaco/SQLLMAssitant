# SQL LM Assistant v1.0

A cross-platform desktop application that connects to Oracle databases and generates probabilistic join suggestions by reading data dictionary metadata. Discovers implicit relationships between tables even when physical PK/FK constraints don't exist.

## Features

- **Probabilistic Join Inference** - Scores candidate joins using structural, semantic, comment, and data-evidence signals
- **Visual Graph Explorer** - Interactive React Flow graph with tables as nodes and joins as color-coded edges
- **Safe Sampling** - Validates joins against real data without full table scans
- **Risk Assessment** - SAFE / WARNING / RISKY badges based on fan-out and orphan analysis
- **Header/Lines Detection** - Special pattern recognition for Oracle EBS-style table pairs
- **Offline-First** - Caches metadata and inferred graph in SQLite after initial scan
- **Light & Dark Theme** - Toggle between light and dark UI modes (persisted across sessions)
- **Mock Mode** - Develop and explore the UI without an Oracle connection
- **SQL & Markdown Export** - Generate join SQL snippets and detailed analysis reports
- **Encrypted Credentials** - AES-256-GCM encryption for stored connection passwords

## Architecture

```
+---------------------------------------------------+
|              Tauri Desktop App                     |
|  +-----------+  +------------+  +-----------+     |
|  |  Sidebar  |  |   Graph    |  |  Details  |     |
|  |  Search   |  |  React Flow|  |  Panel    |     |
|  |  Filters  |  |  Canvas    |  |  SQL Gen  |     |
|  +-----------+  +------------+  +-----------+     |
|  +-----------------------------------------------+|
|  |     Join Inference Engine (TypeScript)         ||
|  |  Structural | Semantic | Comments | Data      ||
|  +-----------------------------------------------+|
|  +-----------------------------------------------+|
|  |     Tauri Backend (Rust)                       ||
|  |  Crypto | SQLite Cache | Sidecar Mgmt         ||
|  +-----------------------------------------------+|
+-------------------+-------------------------------+
                    | HTTP (localhost:17543)
+-------------------v-------------------------------+
|         Java JDBC Sidecar (Javalin)               |
|  Connection Pool | Oracle Queries | Sampling      |
+-------------------+-------------------------------+
                    | JDBC
              +-----v-----+
              |  Oracle DB |
              +-----------+
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop shell | Tauri 2 (Rust) |
| Frontend | React 18 + TypeScript + Vite |
| Graph visualization | React Flow v12 |
| Styling | Tailwind CSS (light/dark themes) |
| State management | Zustand |
| Local cache | SQLite (via rusqlite) |
| Credential encryption | AES-256-GCM |
| Oracle connectivity | Java sidecar (Javalin + HikariCP + OJDBC) |
| Graph layout | dagre |

## Project Structure

```
SQLLMAssitant/
├── src-ui/                 # React + TypeScript frontend
│   └── src/
│       ├── components/     # UI components (layout, graph, connection, ui)
│       ├── engine/         # Join inference engine (scoring, candidate gen)
│       ├── services/       # API clients, cache, metadata
│       ├── stores/         # Zustand state management
│       ├── hooks/          # React hooks (useGraph, useSearch, useJoinDetails)
│       └── mock/           # Mock data for development without Oracle
├── src-tauri/              # Tauri Rust backend
│   ├── src/                # crypto, db, sidecar management, Tauri commands
│   └── migrations/         # SQLite schema migrations
├── sidecar-java/           # Java JDBC sidecar (Javalin HTTP server)
│   └── src/main/java/      # Routes, Oracle queries, models, connection pool
└── shared/                 # Shared TypeScript type definitions
```

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | >= 18 | For UI development |
| Rust | >= 1.70 | Install via [rustup](https://rustup.rs/) |
| Java JDK | >= 17 | For the Oracle sidecar |
| Maven | >= 3.8 | To build the sidecar JAR |
| Tauri deps | latest | [Platform-specific prerequisites](https://tauri.app/start/prerequisites/) |

## Quick Start

### 1. Install frontend dependencies

```bash
cd src-ui
npm install
```

### 2. Run in Mock Mode (no Oracle needed)

```bash
cd src-ui
npm run dev
# Opens at http://localhost:1420 with mock data
```

Toggle **Mock Mode** in the top bar to switch between mock and live data.

### 3. Full Stack (with Oracle)

```bash
# Terminal 1 - Build and start the Java sidecar
cd sidecar-java
mvn clean package -DskipTests
java -jar target/sidecar-java-1.0.0.jar --port 17543

# Terminal 2 - Start the Tauri app
cd src-ui
npm run tauri dev
```

### 4. Run tests

```bash
cd src-ui
npm test
```

## Packaging for Distribution

### Windows
```bash
cd src-ui
npm run tauri build
# Output: src-tauri/target/release/bundle/msi/
```

### macOS
```bash
cd src-ui
npm run tauri build
# Output: src-tauri/target/release/bundle/dmg/
```

### Linux
```bash
cd src-ui
npm run tauri build
# Output: src-tauri/target/release/bundle/deb/ and appimage/
```

### Packaging the Java sidecar

Bundle the fat JAR alongside the Tauri binary. For a minimal JRE:

```bash
cd sidecar-java
mvn package -Pjlink
# Creates target/jre-minimal/ with custom runtime image
```

## Required Oracle Privileges

The app uses `ALL_*` dictionary views by default (no DBA role required).

### Minimum (read-only):
```sql
GRANT CREATE SESSION TO your_user;
-- ALL_TABLES, ALL_TAB_COLUMNS, ALL_TAB_COMMENTS, ALL_COL_COMMENTS
-- are accessible by default for objects the user can see
```

### Recommended (full scoring accuracy):
```sql
GRANT SELECT ON SYS.ALL_TAB_COL_STATISTICS TO your_user;
GRANT SELECT ON SYS.ALL_CONSTRAINTS TO your_user;
GRANT SELECT ON SYS.ALL_CONS_COLUMNS TO your_user;
GRANT SELECT ON SYS.ALL_INDEXES TO your_user;
GRANT SELECT ON SYS.ALL_IND_COLUMNS TO your_user;
```

### DBA role (best results, access to all schemas):
```sql
GRANT SELECT_CATALOG_ROLE TO your_user;
```

## Configuration

### Scoring Weights

| Factor | Default | Description |
|--------|---------|-------------|
| Structural | 0.35 | Datatype compatibility (type family, length, precision) |
| Semantic | 0.30 | Name similarity (tokens, suffix patterns, header/lines) |
| Comments | 0.10 | Column/table comment text similarity |
| Data Evidence | 0.25 | Sample-based validation (coverage, orphans, fan-out) |

When data evidence is unavailable, weights auto-redistribute:
Structural: 0.47, Semantic: 0.40, Comments: 0.13

### Sampling Defaults

| Parameter | Default | Description |
|-----------|---------|-------------|
| Sample size | 2,000 | Rows sampled per table via `FETCH FIRST N ROWS ONLY` |
| Query timeout | 5s | Max execution time per sample query |
| Max candidates/column | 10 | Limit candidate pairs per column |
| Min score threshold | 20% | Minimum overall score to display |

### Sidecar Defaults

| Parameter | Default | Description |
|-----------|---------|-------------|
| Port | 17543 | HTTP port for localhost sidecar |
| Connection pool | 5 | Max concurrent Oracle connections (HikariCP) |
| Connection timeout | 30s | Pool acquisition timeout |

## Join Inference Engine

### How It Works

1. **Candidate Generation** - Builds an inverted index on tokenized column names. Only pairs columns with key-like patterns (`_ID`, `_KEY`, `_CODE`, etc.) to avoid O(N^2) comparisons.

2. **Structural Scoring** - Compares Oracle datatypes (NUMBER, VARCHAR2, DATE families), lengths, precision, scale, and nullable flags.

3. **Semantic Scoring** - Tokenizes column names, computes Jaccard similarity, applies suffix pattern bonuses, and detects header/lines table patterns (e.g., PO_HEADERS <-> PO_LINES).

4. **Comment Scoring** - Weighted token overlap on column and table comments, with domain term boosting.

5. **Data Evidence** - Safe sampling queries compute coverage (% of values that match), orphan rates, and fan-out statistics.

6. **Risk Assessment**:
   - **SAFE** (green): Low fan-out, high coverage, predictable join
   - **WARNING** (amber): Moderate fan-out or partial coverage
   - **RISKY** (red): High fan-out, many orphans, possible Cartesian risk

### Special Patterns Detected

| Pattern | Behavior |
|---------|----------|
| `*_HEADER` / `*_LINES` (HDR/DTL/LIN) | Boosted join priority (+0.4) |
| Exact column name match | Score = 1.0 semantic |
| `*_ID`, `*_KEY`, `*_CODE` suffixes | Key-like pattern bonus |
| Column name contains other table's tokens | Direction inference (A references B) |

## Security

- **Credentials** - Encrypted at rest using AES-256-GCM with machine-specific key derivation
- **SQL Injection** - All Oracle identifiers validated against `[A-Z0-9_#$]` regex and double-quote wrapped
- **Sampling Safety** - Uses `FETCH FIRST N ROWS ONLY` with query timeouts; never full table scans
- **Least Privilege** - Prefers `ALL_*` views; falls back gracefully when `DBA_*` not accessible
- **Local Only** - Sidecar binds to localhost only; no external network exposure

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -m 'Add my feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.
