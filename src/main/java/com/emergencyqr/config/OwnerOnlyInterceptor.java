package com.emergencyqr.config;

import com.emergencyqr.service.SessionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;

/**
 * Every API address containing {profileId} is private to that profile's owner.
 * Public pages use the random QR code instead, so new {profileId} endpoints are protected automatically.
 */
@Component
public class OwnerOnlyInterceptor implements HandlerInterceptor {

    private final SessionService sessionService;

    public OwnerOnlyInterceptor(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        Object variables = request.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE);
        Object requested = variables instanceof Map<?, ?> map ? map.get("profileId") : null;
        if (requested == null) {
            return true;
        }

        UUID signedInAs = sessionService.currentProfileId(request).orElse(null);
        if (signedInAs == null) {
            return reject(response, HttpServletResponse.SC_UNAUTHORIZED, "Please sign in");
        }
        if (!signedInAs.toString().equalsIgnoreCase(requested.toString())) {
            return reject(response, HttpServletResponse.SC_FORBIDDEN, "You can only access your own profile");
        }
        return true;
    }

    private static boolean reject(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write("{\"message\":\"" + message + "\"}");
        return false;
    }
}
