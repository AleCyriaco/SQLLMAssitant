import { useMemo } from 'react';
import type { TableMeta } from '../engine/types';

/**
 * Filter tables by a search query. Matches against table name, column names,
 * and comments (case-insensitive).
 */
export function useSearch(tables: TableMeta[], query: string): TableMeta[] {
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tables;

    return tables.filter((t) => {
      // Match table name
      if (t.tableName.toLowerCase().includes(q)) return true;
      // Match comments
      if (t.comments?.toLowerCase().includes(q)) return true;
      // Match any column name or column comment
      return t.columns.some(
        (c) =>
          c.columnName.toLowerCase().includes(q) ||
          c.comments?.toLowerCase().includes(q),
      );
    });
  }, [tables, query]);
}
