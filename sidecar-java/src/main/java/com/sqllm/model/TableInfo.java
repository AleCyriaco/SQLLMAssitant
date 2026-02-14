package com.sqllm.model;

public class TableInfo {
    private String tableName;
    private String comments;
    private long rowCount;

    public TableInfo() {
    }

    public TableInfo(String tableName, String comments, long rowCount) {
        this.tableName = tableName;
        this.comments = comments;
        this.rowCount = rowCount;
    }

    public String getTableName() {
        return tableName;
    }

    public void setTableName(String tableName) {
        this.tableName = tableName;
    }

    public String getComments() {
        return comments;
    }

    public void setComments(String comments) {
        this.comments = comments;
    }

    public long getRowCount() {
        return rowCount;
    }

    public void setRowCount(long rowCount) {
        this.rowCount = rowCount;
    }
}
