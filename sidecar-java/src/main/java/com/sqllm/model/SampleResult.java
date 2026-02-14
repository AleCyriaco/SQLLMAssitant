package com.sqllm.model;

public class SampleResult {
    private int sampleSize;
    private double coverageAtoB;
    private double coverageBtoA;
    private double orphanRateA;
    private double orphanRateB;
    private double estimatedFanOutAvg;
    private double estimatedFanOutMax;
    private String notes;

    public SampleResult() {
    }

    public int getSampleSize() {
        return sampleSize;
    }

    public void setSampleSize(int sampleSize) {
        this.sampleSize = sampleSize;
    }

    public double getCoverageAtoB() {
        return coverageAtoB;
    }

    public void setCoverageAtoB(double coverageAtoB) {
        this.coverageAtoB = coverageAtoB;
    }

    public double getCoverageBtoA() {
        return coverageBtoA;
    }

    public void setCoverageBtoA(double coverageBtoA) {
        this.coverageBtoA = coverageBtoA;
    }

    public double getOrphanRateA() {
        return orphanRateA;
    }

    public void setOrphanRateA(double orphanRateA) {
        this.orphanRateA = orphanRateA;
    }

    public double getOrphanRateB() {
        return orphanRateB;
    }

    public void setOrphanRateB(double orphanRateB) {
        this.orphanRateB = orphanRateB;
    }

    public double getEstimatedFanOutAvg() {
        return estimatedFanOutAvg;
    }

    public void setEstimatedFanOutAvg(double estimatedFanOutAvg) {
        this.estimatedFanOutAvg = estimatedFanOutAvg;
    }

    public double getEstimatedFanOutMax() {
        return estimatedFanOutMax;
    }

    public void setEstimatedFanOutMax(double estimatedFanOutMax) {
        this.estimatedFanOutMax = estimatedFanOutMax;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
