package com.emergencyqr.dto;

import java.util.List;

public class CreateProfileRequest {
    private String firstName;
    private String lastName;
    private String email;
    private String password;
    private String cityArea;
    private String bloodGroup;
    private String medicalNotes;
    private String securityQuestion;
    private String securityAnswer;
    private List<String> emergencyPhones;
    private List<String> emergencyEmails;

    // Getters and Setters
    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public String getCityArea() {
        return cityArea;
    }

    public void setCityArea(String cityArea) {
        this.cityArea = cityArea;
    }

    public String getBloodGroup() {
        return bloodGroup;
    }

    public void setBloodGroup(String bloodGroup) {
        this.bloodGroup = bloodGroup;
    }

    public String getMedicalNotes() {
        return medicalNotes;
    }

    public void setMedicalNotes(String medicalNotes) {
        this.medicalNotes = medicalNotes;
    }

    public List<String> getEmergencyPhones() {
        return emergencyPhones;
    }

    public void setEmergencyPhones(List<String> emergencyPhones) {
        this.emergencyPhones = emergencyPhones;
    }

    public List<String> getEmergencyEmails() {
        return emergencyEmails;
    }

    public void setEmergencyEmails(List<String> emergencyEmails) {
        this.emergencyEmails = emergencyEmails;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getSecurityQuestion() {
        return securityQuestion;
    }

    public void setSecurityQuestion(String securityQuestion) {
        this.securityQuestion = securityQuestion;
    }

    public String getSecurityAnswer() {
        return securityAnswer;
    }

    public void setSecurityAnswer(String securityAnswer) {
        this.securityAnswer = securityAnswer;
    }
}

