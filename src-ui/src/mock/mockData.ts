import type { TableMeta, JoinCandidate } from '../engine/types';

// ---------------------------------------------------------------------------
// Mock Tables
// ---------------------------------------------------------------------------

const SCHEMA = 'APPS';

export const mockTables: TableMeta[] = [
  // ---- PO_HEADERS ----
  {
    schema: SCHEMA,
    tableName: 'PO_HEADERS',
    comments: 'Purchase order header records',
    columns: [
      { columnName: 'PO_HEADER_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 142500, numNulls: 0, density: 0.000007, comments: 'Primary key' },
      { columnName: 'PO_NUMBER', dataType: 'VARCHAR2', dataLength: 30, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 142500, numNulls: 0, density: 0.000007, comments: 'Unique PO number' },
      { columnName: 'VENDOR_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 3200, numNulls: 0, density: 0.000312, comments: 'FK to AP_SUPPLIERS' },
      { columnName: 'VENDOR_SITE_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: true, numDistinct: 4800, numNulls: 230, density: 0.000208, comments: 'FK to AP_SUPPLIER_SITES' },
      { columnName: 'CURRENCY_CODE', dataType: 'VARCHAR2', dataLength: 15, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 12, numNulls: 0, density: 0.083333, comments: 'Transaction currency' },
      { columnName: 'TOTAL_AMOUNT', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 2, nullable: true, numDistinct: 98700, numNulls: 150, density: 0.00001, comments: 'Total PO amount' },
      { columnName: 'STATUS', dataType: 'VARCHAR2', dataLength: 25, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 5, numNulls: 0, density: 0.2, comments: 'Order status' },
      { columnName: 'CREATED_BY', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 450, numNulls: 0, density: 0.002222, comments: 'FK to FND_USER' },
      { columnName: 'CREATION_DATE', dataType: 'DATE', dataLength: null, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 1825, numNulls: 0, density: 0.000548, comments: 'Row creation date' },
      { columnName: 'ORG_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 8, numNulls: 0, density: 0.125, comments: 'Operating unit identifier' },
    ],
  },
  // ---- PO_LINES ----
  {
    schema: SCHEMA,
    tableName: 'PO_LINES',
    comments: 'Purchase order line items',
    columns: [
      { columnName: 'PO_LINE_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 578000, numNulls: 0, density: 0.0000017, comments: 'Primary key' },
      { columnName: 'PO_HEADER_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 142500, numNulls: 0, density: 0.000007, comments: 'FK to PO_HEADERS' },
      { columnName: 'LINE_NUM', dataType: 'NUMBER', dataLength: null, dataPrecision: 9, dataScale: 0, nullable: false, numDistinct: 50, numNulls: 0, density: 0.02, comments: 'Line sequence number' },
      { columnName: 'ITEM_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: true, numDistinct: 24000, numNulls: 12000, density: 0.0000416, comments: 'FK to MTL_SYSTEM_ITEMS' },
      { columnName: 'ITEM_DESCRIPTION', dataType: 'VARCHAR2', dataLength: 240, dataPrecision: null, dataScale: null, nullable: true, numDistinct: 45000, numNulls: 200, density: 0.0000222, comments: 'Free-text item description' },
      { columnName: 'UNIT_PRICE', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 4, nullable: false, numDistinct: 32000, numNulls: 0, density: 0.00003125, comments: 'Price per unit' },
      { columnName: 'QUANTITY', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 2, nullable: false, numDistinct: 1200, numNulls: 0, density: 0.000833, comments: 'Ordered quantity' },
      { columnName: 'CATEGORY_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: true, numDistinct: 680, numNulls: 5000, density: 0.00147, comments: 'Item category' },
    ],
  },
  // ---- AP_INVOICES ----
  {
    schema: SCHEMA,
    tableName: 'AP_INVOICES',
    comments: 'Accounts payable invoice headers',
    columns: [
      { columnName: 'INVOICE_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 310000, numNulls: 0, density: 0.0000032, comments: 'Primary key' },
      { columnName: 'INVOICE_NUM', dataType: 'VARCHAR2', dataLength: 50, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 310000, numNulls: 0, density: 0.0000032, comments: 'Supplier invoice number' },
      { columnName: 'VENDOR_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 3200, numNulls: 0, density: 0.000312, comments: 'FK to AP_SUPPLIERS' },
      { columnName: 'INVOICE_AMOUNT', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 2, nullable: false, numDistinct: 205000, numNulls: 0, density: 0.00000488, comments: 'Total invoice amount' },
      { columnName: 'INVOICE_DATE', dataType: 'DATE', dataLength: null, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 2100, numNulls: 0, density: 0.000476, comments: 'Invoice date' },
      { columnName: 'PO_HEADER_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: true, numDistinct: 120000, numNulls: 45000, density: 0.0000083, comments: 'Matched PO header' },
      { columnName: 'PAYMENT_STATUS', dataType: 'VARCHAR2', dataLength: 25, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 4, numNulls: 0, density: 0.25, comments: 'Payment status flag' },
      { columnName: 'ORG_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 8, numNulls: 0, density: 0.125, comments: 'Operating unit' },
      { columnName: 'CREATED_BY', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 380, numNulls: 0, density: 0.002631, comments: 'User who created' },
    ],
  },
  // ---- AP_INVOICE_LINES ----
  {
    schema: SCHEMA,
    tableName: 'AP_INVOICE_LINES',
    comments: 'Accounts payable invoice line details',
    columns: [
      { columnName: 'INVOICE_LINE_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 870000, numNulls: 0, density: 0.00000115, comments: 'Primary key' },
      { columnName: 'INVOICE_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 310000, numNulls: 0, density: 0.0000032, comments: 'FK to AP_INVOICES' },
      { columnName: 'LINE_NUMBER', dataType: 'NUMBER', dataLength: null, dataPrecision: 9, dataScale: 0, nullable: false, numDistinct: 30, numNulls: 0, density: 0.0333, comments: 'Line sequence' },
      { columnName: 'LINE_TYPE', dataType: 'VARCHAR2', dataLength: 25, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 3, numNulls: 0, density: 0.333, comments: 'ITEM, TAX, FREIGHT' },
      { columnName: 'AMOUNT', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 2, nullable: false, numDistinct: 180000, numNulls: 0, density: 0.0000055, comments: 'Line amount' },
      { columnName: 'PO_LINE_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: true, numDistinct: 420000, numNulls: 95000, density: 0.00000238, comments: 'Matched PO line' },
      { columnName: 'ACCOUNTING_DATE', dataType: 'DATE', dataLength: null, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 1900, numNulls: 0, density: 0.000526, comments: 'GL accounting date' },
    ],
  },
  // ---- GL_JE_HEADERS ----
  {
    schema: SCHEMA,
    tableName: 'GL_JE_HEADERS',
    comments: 'General ledger journal entry headers',
    columns: [
      { columnName: 'JE_HEADER_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 520000, numNulls: 0, density: 0.00000192, comments: 'Primary key' },
      { columnName: 'JE_BATCH_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 95000, numNulls: 0, density: 0.0000105, comments: 'FK to GL_JE_BATCHES' },
      { columnName: 'PERIOD_NAME', dataType: 'VARCHAR2', dataLength: 15, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 60, numNulls: 0, density: 0.01667, comments: 'Accounting period' },
      { columnName: 'JE_CATEGORY', dataType: 'VARCHAR2', dataLength: 25, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 18, numNulls: 0, density: 0.0556, comments: 'Journal category' },
      { columnName: 'JE_SOURCE', dataType: 'VARCHAR2', dataLength: 25, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 12, numNulls: 0, density: 0.0833, comments: 'Journal source' },
      { columnName: 'STATUS', dataType: 'VARCHAR2', dataLength: 1, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 3, numNulls: 0, density: 0.333, comments: 'P=Posted, U=Unposted' },
      { columnName: 'LEDGER_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 4, numNulls: 0, density: 0.25, comments: 'Set of books / ledger' },
      { columnName: 'CREATED_BY', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 310, numNulls: 0, density: 0.003226, comments: 'FK to FND_USER' },
    ],
  },
  // ---- GL_JE_LINES ----
  {
    schema: SCHEMA,
    tableName: 'GL_JE_LINES',
    comments: 'General ledger journal entry line details',
    columns: [
      { columnName: 'JE_LINE_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 2400000, numNulls: 0, density: 0.000000417, comments: 'Primary key (synthetic)' },
      { columnName: 'JE_HEADER_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 520000, numNulls: 0, density: 0.00000192, comments: 'FK to GL_JE_HEADERS' },
      { columnName: 'CODE_COMBINATION_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 8500, numNulls: 0, density: 0.000118, comments: 'FK to GL_CODE_COMBINATIONS' },
      { columnName: 'ENTERED_DR', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 2, nullable: true, numDistinct: 650000, numNulls: 1100000, density: 0.00000154, comments: 'Entered debit amount' },
      { columnName: 'ENTERED_CR', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 2, nullable: true, numDistinct: 650000, numNulls: 1100000, density: 0.00000154, comments: 'Entered credit amount' },
      { columnName: 'ACCOUNTED_DR', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 2, nullable: true, numDistinct: 680000, numNulls: 1100000, density: 0.00000147, comments: 'Functional debit' },
      { columnName: 'ACCOUNTED_CR', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 2, nullable: true, numDistinct: 680000, numNulls: 1100000, density: 0.00000147, comments: 'Functional credit' },
      { columnName: 'PERIOD_NAME', dataType: 'VARCHAR2', dataLength: 15, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 60, numNulls: 0, density: 0.01667, comments: 'Accounting period' },
    ],
  },
  // ---- HR_EMPLOYEES ----
  {
    schema: SCHEMA,
    tableName: 'HR_EMPLOYEES',
    comments: 'Human resources employee master',
    columns: [
      { columnName: 'EMPLOYEE_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 12000, numNulls: 0, density: 0.0000833, comments: 'Primary key' },
      { columnName: 'EMPLOYEE_NUMBER', dataType: 'VARCHAR2', dataLength: 30, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 12000, numNulls: 0, density: 0.0000833, comments: 'Employee badge number' },
      { columnName: 'FIRST_NAME', dataType: 'VARCHAR2', dataLength: 150, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 4200, numNulls: 0, density: 0.000238, comments: 'First name' },
      { columnName: 'LAST_NAME', dataType: 'VARCHAR2', dataLength: 150, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 7800, numNulls: 0, density: 0.000128, comments: 'Last name' },
      { columnName: 'EMAIL', dataType: 'VARCHAR2', dataLength: 240, dataPrecision: null, dataScale: null, nullable: true, numDistinct: 11800, numNulls: 200, density: 0.0000847, comments: 'Email address' },
      { columnName: 'DEPARTMENT_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: true, numDistinct: 85, numNulls: 120, density: 0.01176, comments: 'FK to HR_DEPARTMENTS' },
      { columnName: 'MANAGER_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: true, numDistinct: 1200, numNulls: 15, density: 0.000833, comments: 'FK to HR_EMPLOYEES (self)' },
      { columnName: 'HIRE_DATE', dataType: 'DATE', dataLength: null, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 3100, numNulls: 0, density: 0.000323, comments: 'Date of hire' },
      { columnName: 'ORG_ID', dataType: 'NUMBER', dataLength: null, dataPrecision: 15, dataScale: 0, nullable: false, numDistinct: 8, numNulls: 0, density: 0.125, comments: 'Operating unit' },
    ],
  },
  // ---- FND_LOOKUP_VALUES ----
  {
    schema: SCHEMA,
    tableName: 'FND_LOOKUP_VALUES',
    comments: 'Application lookup codes and meanings',
    columns: [
      { columnName: 'LOOKUP_TYPE', dataType: 'VARCHAR2', dataLength: 30, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 1450, numNulls: 0, density: 0.00069, comments: 'Lookup type code' },
      { columnName: 'LOOKUP_CODE', dataType: 'VARCHAR2', dataLength: 30, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 18500, numNulls: 0, density: 0.000054, comments: 'Lookup value code' },
      { columnName: 'MEANING', dataType: 'VARCHAR2', dataLength: 80, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 17200, numNulls: 0, density: 0.0000581, comments: 'Display meaning' },
      { columnName: 'DESCRIPTION', dataType: 'VARCHAR2', dataLength: 240, dataPrecision: null, dataScale: null, nullable: true, numDistinct: 15000, numNulls: 3500, density: 0.0000667, comments: 'Long description' },
      { columnName: 'ENABLED_FLAG', dataType: 'VARCHAR2', dataLength: 1, dataPrecision: null, dataScale: null, nullable: false, numDistinct: 2, numNulls: 0, density: 0.5, comments: 'Y or N' },
      { columnName: 'START_DATE_ACTIVE', dataType: 'DATE', dataLength: null, dataPrecision: null, dataScale: null, nullable: true, numDistinct: 800, numNulls: 6000, density: 0.00125, comments: 'Effective start' },
      { columnName: 'END_DATE_ACTIVE', dataType: 'DATE', dataLength: null, dataPrecision: null, dataScale: null, nullable: true, numDistinct: 200, numNulls: 16000, density: 0.005, comments: 'Effective end' },
    ],
  },
];

// ---------------------------------------------------------------------------
// Mock Join Candidates
// ---------------------------------------------------------------------------

export const mockJoinCandidates: JoinCandidate[] = [
  // 1 - PO_HEADERS -> PO_LINES (classic header-line FK)
  {
    schemaA: SCHEMA, tableA: 'PO_HEADERS', columnA: 'PO_HEADER_ID',
    schemaB: SCHEMA, tableB: 'PO_LINES', columnB: 'PO_HEADER_ID',
    direction: 'A_REFERENCES_B', matchScorePercent: 98.5, safetyScorePercent: 97.0, overallScorePercent: 97.8,
    inferredCardinality: '1:N',
    explanations: [
      'Exact column name match on PO_HEADER_ID',
      'Same data type NUMBER(15,0)',
      'numDistinct values match exactly (142 500)',
      'Column comments both reference PO_HEADERS',
      'Classic header/lines naming pattern detected',
    ],
    riskBadge: 'SAFE', structuralScore: 99, semanticScore: 97, commentsScore: 95, dataEvidenceScore: 99,
  },
  // 2 - AP_INVOICES -> AP_INVOICE_LINES
  {
    schemaA: SCHEMA, tableA: 'AP_INVOICES', columnA: 'INVOICE_ID',
    schemaB: SCHEMA, tableB: 'AP_INVOICE_LINES', columnB: 'INVOICE_ID',
    direction: 'A_REFERENCES_B', matchScorePercent: 97.2, safetyScorePercent: 96.0, overallScorePercent: 96.6,
    inferredCardinality: '1:N',
    explanations: [
      'Exact column name match on INVOICE_ID',
      'numDistinct identical (310 000)',
      'Table naming convention AP_INVOICES / AP_INVOICE_LINES',
    ],
    riskBadge: 'SAFE', structuralScore: 98, semanticScore: 96, commentsScore: 94, dataEvidenceScore: 98,
  },
  // 3 - PO_HEADERS -> AP_INVOICES via PO_HEADER_ID
  {
    schemaA: SCHEMA, tableA: 'PO_HEADERS', columnA: 'PO_HEADER_ID',
    schemaB: SCHEMA, tableB: 'AP_INVOICES', columnB: 'PO_HEADER_ID',
    direction: 'A_REFERENCES_B', matchScorePercent: 88.0, safetyScorePercent: 72.0, overallScorePercent: 80.0,
    inferredCardinality: '1:N',
    explanations: [
      'Column name match PO_HEADER_ID',
      'AP_INVOICES.PO_HEADER_ID is nullable (45 000 nulls) - partial match only',
      'numDistinct differs (142 500 vs 120 000)',
    ],
    riskBadge: 'WARNING', structuralScore: 90, semanticScore: 82, commentsScore: 75, dataEvidenceScore: 73,
  },
  // 4 - AP_INVOICE_LINES -> PO_LINES via PO_LINE_ID
  {
    schemaA: SCHEMA, tableA: 'AP_INVOICE_LINES', columnA: 'PO_LINE_ID',
    schemaB: SCHEMA, tableB: 'PO_LINES', columnB: 'PO_LINE_ID',
    direction: 'B_REFERENCES_A', matchScorePercent: 85.5, safetyScorePercent: 68.0, overallScorePercent: 76.8,
    inferredCardinality: 'N:1',
    explanations: [
      'Exact column name match PO_LINE_ID',
      'AP_INVOICE_LINES.PO_LINE_ID is nullable (95 000 nulls)',
      'numDistinct differs significantly (420 000 vs 578 000)',
    ],
    riskBadge: 'WARNING', structuralScore: 88, semanticScore: 80, commentsScore: 70, dataEvidenceScore: 69,
  },
  // 5 - GL_JE_HEADERS -> GL_JE_LINES
  {
    schemaA: SCHEMA, tableA: 'GL_JE_HEADERS', columnA: 'JE_HEADER_ID',
    schemaB: SCHEMA, tableB: 'GL_JE_LINES', columnB: 'JE_HEADER_ID',
    direction: 'A_REFERENCES_B', matchScorePercent: 97.8, safetyScorePercent: 96.5, overallScorePercent: 97.2,
    inferredCardinality: '1:N',
    explanations: [
      'Exact column name match JE_HEADER_ID',
      'numDistinct identical (520 000)',
      'Header/Lines pattern detected',
    ],
    riskBadge: 'SAFE', structuralScore: 99, semanticScore: 96, commentsScore: 95, dataEvidenceScore: 98,
  },
  // 6 - PO_HEADERS.VENDOR_ID -> AP_INVOICES.VENDOR_ID
  {
    schemaA: SCHEMA, tableA: 'PO_HEADERS', columnA: 'VENDOR_ID',
    schemaB: SCHEMA, tableB: 'AP_INVOICES', columnB: 'VENDOR_ID',
    direction: 'UNKNOWN', matchScorePercent: 91.0, safetyScorePercent: 85.0, overallScorePercent: 88.0,
    inferredCardinality: 'N:N',
    explanations: [
      'Exact column name match VENDOR_ID',
      'Both columns reference AP_SUPPLIERS',
      'N:N relationship - both tables have multiple rows per vendor',
      'numDistinct matches (3 200)',
    ],
    riskBadge: 'SAFE', structuralScore: 92, semanticScore: 90, commentsScore: 88, dataEvidenceScore: 82,
  },
  // 7 - PO_HEADERS.CREATED_BY -> HR_EMPLOYEES.EMPLOYEE_ID
  {
    schemaA: SCHEMA, tableA: 'PO_HEADERS', columnA: 'CREATED_BY',
    schemaB: SCHEMA, tableB: 'HR_EMPLOYEES', columnB: 'EMPLOYEE_ID',
    direction: 'A_REFERENCES_B', matchScorePercent: 62.0, safetyScorePercent: 55.0, overallScorePercent: 58.5,
    inferredCardinality: 'N:1',
    explanations: [
      'Column names differ (CREATED_BY vs EMPLOYEE_ID)',
      'Semantic match: CREATED_BY often references an employee/user table',
      'numDistinct: 450 vs 12 000 - plausible subset',
      'No FK constraint found - join based on naming heuristic only',
    ],
    riskBadge: 'WARNING', structuralScore: 50, semanticScore: 72, commentsScore: 55, dataEvidenceScore: 57,
  },
  // 8 - HR_EMPLOYEES self-join (MANAGER_ID)
  {
    schemaA: SCHEMA, tableA: 'HR_EMPLOYEES', columnA: 'MANAGER_ID',
    schemaB: SCHEMA, tableB: 'HR_EMPLOYEES', columnB: 'EMPLOYEE_ID',
    direction: 'A_REFERENCES_B', matchScorePercent: 82.0, safetyScorePercent: 78.0, overallScorePercent: 80.0,
    inferredCardinality: 'N:1',
    explanations: [
      'Self-referential join detected',
      'MANAGER_ID comment says "FK to HR_EMPLOYEES"',
      'numDistinct 1 200 < 12 000 (managers are subset)',
    ],
    riskBadge: 'SAFE', structuralScore: 75, semanticScore: 85, commentsScore: 90, dataEvidenceScore: 70,
  },
  // 9 - GL_JE_HEADERS.PERIOD_NAME -> GL_JE_LINES.PERIOD_NAME (denorm)
  {
    schemaA: SCHEMA, tableA: 'GL_JE_HEADERS', columnA: 'PERIOD_NAME',
    schemaB: SCHEMA, tableB: 'GL_JE_LINES', columnB: 'PERIOD_NAME',
    direction: 'UNKNOWN', matchScorePercent: 70.0, safetyScorePercent: 35.0, overallScorePercent: 52.5,
    inferredCardinality: 'N:N',
    explanations: [
      'Exact column name match PERIOD_NAME',
      'WARNING: This is a denormalized column, not a true FK',
      'Both have only 60 distinct values - low selectivity',
      'Joining on this alone produces a very large Cartesian product',
    ],
    riskBadge: 'RISKY', structuralScore: 72, semanticScore: 68, commentsScore: 60, dataEvidenceScore: 10,
  },
  // 10 - PO_HEADERS.ORG_ID -> AP_INVOICES.ORG_ID
  {
    schemaA: SCHEMA, tableA: 'PO_HEADERS', columnA: 'ORG_ID',
    schemaB: SCHEMA, tableB: 'AP_INVOICES', columnB: 'ORG_ID',
    direction: 'UNKNOWN', matchScorePercent: 65.0, safetyScorePercent: 25.0, overallScorePercent: 45.0,
    inferredCardinality: 'N:N',
    explanations: [
      'Exact column name match ORG_ID',
      'WARNING: Only 8 distinct values - very low selectivity',
      'This is a partition/security column, not a business FK',
      'Joining on this alone will produce massive fan-out',
    ],
    riskBadge: 'RISKY', structuralScore: 60, semanticScore: 55, commentsScore: 40, dataEvidenceScore: 5,
  },
  // 11 - PO_HEADERS.ORG_ID -> HR_EMPLOYEES.ORG_ID
  {
    schemaA: SCHEMA, tableA: 'PO_HEADERS', columnA: 'ORG_ID',
    schemaB: SCHEMA, tableB: 'HR_EMPLOYEES', columnB: 'ORG_ID',
    direction: 'UNKNOWN', matchScorePercent: 64.0, safetyScorePercent: 22.0, overallScorePercent: 43.0,
    inferredCardinality: 'N:N',
    explanations: [
      'Exact column name match ORG_ID',
      'WARNING: Only 8 distinct values',
      'Cross-module join (PO to HR) on low-selectivity column',
    ],
    riskBadge: 'RISKY', structuralScore: 58, semanticScore: 50, commentsScore: 38, dataEvidenceScore: 5,
  },
  // 12 - AP_INVOICES.CREATED_BY -> HR_EMPLOYEES.EMPLOYEE_ID
  {
    schemaA: SCHEMA, tableA: 'AP_INVOICES', columnA: 'CREATED_BY',
    schemaB: SCHEMA, tableB: 'HR_EMPLOYEES', columnB: 'EMPLOYEE_ID',
    direction: 'A_REFERENCES_B', matchScorePercent: 60.0, safetyScorePercent: 53.0, overallScorePercent: 56.5,
    inferredCardinality: 'N:1',
    explanations: [
      'Column names differ (CREATED_BY vs EMPLOYEE_ID)',
      'Semantic heuristic: CREATED_BY -> user/employee table',
      'numDistinct 380 vs 12 000 (subset)',
    ],
    riskBadge: 'WARNING', structuralScore: 48, semanticScore: 70, commentsScore: 52, dataEvidenceScore: 56,
  },
  // 13 - GL_JE_HEADERS.CREATED_BY -> HR_EMPLOYEES.EMPLOYEE_ID
  {
    schemaA: SCHEMA, tableA: 'GL_JE_HEADERS', columnA: 'CREATED_BY',
    schemaB: SCHEMA, tableB: 'HR_EMPLOYEES', columnB: 'EMPLOYEE_ID',
    direction: 'A_REFERENCES_B', matchScorePercent: 58.0, safetyScorePercent: 50.0, overallScorePercent: 54.0,
    inferredCardinality: 'N:1',
    explanations: [
      'Column names differ (CREATED_BY vs EMPLOYEE_ID)',
      'Semantic heuristic only',
      'numDistinct 310 vs 12 000',
    ],
    riskBadge: 'WARNING', structuralScore: 45, semanticScore: 68, commentsScore: 50, dataEvidenceScore: 53,
  },
  // 14 - PO_HEADERS.STATUS -> FND_LOOKUP_VALUES.LOOKUP_CODE (risky - partial)
  {
    schemaA: SCHEMA, tableA: 'PO_HEADERS', columnA: 'STATUS',
    schemaB: SCHEMA, tableB: 'FND_LOOKUP_VALUES', columnB: 'LOOKUP_CODE',
    direction: 'A_REFERENCES_B', matchScorePercent: 40.0, safetyScorePercent: 18.0, overallScorePercent: 29.0,
    inferredCardinality: 'N:N',
    explanations: [
      'Column names differ significantly (STATUS vs LOOKUP_CODE)',
      'FND_LOOKUP_VALUES requires LOOKUP_TYPE filter to be meaningful',
      'Without the type filter this join fans out dramatically',
      'Only 5 distinct STATUS values vs 18 500 lookup codes',
    ],
    riskBadge: 'RISKY', structuralScore: 30, semanticScore: 42, commentsScore: 20, dataEvidenceScore: 8,
  },
];
