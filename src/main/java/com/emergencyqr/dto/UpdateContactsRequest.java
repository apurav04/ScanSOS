package com.emergencyqr.dto;

import java.util.List;

public record UpdateContactsRequest(List<Contact> contacts) {

    public record Contact(String phone, String email) {
    }
}
