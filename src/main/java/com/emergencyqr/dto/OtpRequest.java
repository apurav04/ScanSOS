package com.emergencyqr.dto;

public class OtpRequest {
    private String channel; // "phone" or "email"
    private String target;
    private String code;
    private String purpose; // "account" for the person signing up, otherwise an emergency contact

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }

    public String getChannel() {
        return channel;
    }

    public void setChannel(String channel) {
        this.channel = channel;
    }

    public String getTarget() {
        return target;
    }

    public void setTarget(String target) {
        this.target = target;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }
}
