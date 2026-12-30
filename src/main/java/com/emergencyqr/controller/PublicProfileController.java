package com.emergencyqr.controller;

import com.emergencyqr.service.ProfileService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

import java.net.URI;
import java.util.UUID;

@Controller
@RequestMapping("/p")
public class PublicProfileController {

    @Autowired
    private ProfileService profileService;

    /** Where the SPA runs; used for /p/{slug} redirect so the profile page loads (e.g. http://localhost:3002 in dev). */
    @Value("${app.frontend.url:${app.base.url:http://localhost:8080}}")
    private String frontendUrl;

    /** Public link: /p/{slug} where slug is the profile's random public code. Redirects to frontend SPA. */
    @GetMapping("/{slugOrId:.+}")
    public ResponseEntity<Void> getPublicProfilePage(@PathVariable("slugOrId") String slugOrId) {
        String slug = slugOrId;
        if (profileService.getProfileBySlug(slug).isPresent()) {
            return redirectToFrontend(slug);
        }
        try {
            UUID uuid = UUID.fromString(slugOrId);
            if (profileService.profileExists(uuid)) {
                slug = profileService.getSlugForProfile(uuid).orElse(uuid.toString());
                return redirectToFrontend(slug);
            }
        } catch (IllegalArgumentException ignored) {
            // Not a UUID, slug not found
        }
        return redirectToFrontend("404");
    }

    private ResponseEntity<Void> redirectToFrontend(String pathSuffix) {
        String path = "/#/p/" + pathSuffix;
        String redirectTo = frontendUrl.endsWith("/") ? frontendUrl + path.substring(1) : frontendUrl + path;
        HttpHeaders headers = new HttpHeaders();
        headers.setLocation(URI.create(redirectTo));
        return new ResponseEntity<>(headers, HttpStatus.FOUND);
    }
}




