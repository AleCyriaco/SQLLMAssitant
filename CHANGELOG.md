# Changelog

All notable changes to SQL LM Assistant will be documented in this file.

## [1.0.0] - 2026-02-14

### Added
- Connection manager with encrypted credential storage (AES-256-GCM)
- Oracle metadata extraction via Java JDBC sidecar (Javalin + HikariCP)
- Join inference engine with four scoring dimensions:
  - Structural compatibility (datatype family, length, precision, scale)
  - Semantic similarity (tokenized names, suffix patterns, header/lines detection)
  - Comment-based similarity (weighted token overlap)
  - Data evidence via safe sampling (coverage, orphan rates, fan-out analysis)
- Interactive graph visualization using React Flow with dagre auto-layout
- Custom table nodes and color-coded join edges (SAFE/WARNING/RISKY)
- Details panel with score breakdowns, explanation bullets, and SQL snippet generation
- Sidebar with search, filters (min score, risk level, schema, pattern), and table list
- Light and dark theme toggle with localStorage persistence
- Mock mode for UI development without Oracle
- SQLite metadata caching for offline-first usage
- SQL and Markdown export for join analysis reports
- Configurable scoring weights and sampling parameters
- Header/lines table pattern recognition (HDR/DTL/LIN variants)
- Direction inference for join relationships
- Cardinality estimation (1:1, 1:N, N:1, N:N)
- Identifier sanitization to prevent SQL injection
- Connection pooling with HikariCP
- Cross-platform support via Tauri (Windows, macOS, Linux)
