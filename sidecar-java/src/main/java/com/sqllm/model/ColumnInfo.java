package com.sqllm.model;

public class ColumnInfo {
    private String columnName;
    private String dataType;
    private int dataLength;
    private Integer dataPrecision;
    private Integer dataScale;
    private String nullable;
    private Long numDistinct;
    private Long numNulls;
    private Double density;
    private String comments;

    public ColumnInfo() {
    }

    public String getColumnName() {
        return columnName;
    }

    public void setColumnName(String columnName) {
        this.columnName = columnName;
    }

    public String getDataType() {
        return dataType;
    }

    public void setDataType(String dataType) {
        this.dataType = dataType;
    }

    public int getDataLength() {
        return dataLength;
    }

    public void setDataLength(int dataLength) {
        this.dataLength = dataLength;
    }

    public Integer getDataPrecision() {
        return dataPrecision;
    }

    public void setDataPrecision(Integer dataPrecision) {
        this.dataPrecision = dataPrecision;
    }

    public Integer getDataScale() {
        return dataScale;
    }

    public void setDataScale(Integer dataScale) {
        this.dataScale = dataScale;
    }

    public String getNullable() {
        return nullable;
    }

    public void setNullable(String nullable) {
        this.nullable = nullable;
    }

    public Long getNumDistinct() {
        return numDistinct;
    }

    public void setNumDistinct(Long numDistinct) {
        this.numDistinct = numDistinct;
    }

    public Long getNumNulls() {
        return numNulls;
    }

    public void setNumNulls(Long numNulls) {
        this.numNulls = numNulls;
    }

    public Double getDensity() {
        return density;
    }

    public void setDensity(Double density) {
        this.density = density;
    }

    public String getComments() {
        return comments;
    }

    public void setComments(String comments) {
        this.comments = comments;
    }
}
