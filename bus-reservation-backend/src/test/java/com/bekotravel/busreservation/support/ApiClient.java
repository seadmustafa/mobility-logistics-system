package com.bekotravel.busreservation.support;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;

/** Minimal real-HTTP client for integration tests (exercises filters, security and serialization). */
public class ApiClient {

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper mapper;
    private final String baseUrl;

    public ApiClient(int port, ObjectMapper mapper) {
        this.baseUrl = "http://localhost:" + port;
        this.mapper = mapper;
    }

    public Response get(String path, String token) {
        return send("GET", path, null, token, null);
    }

    public Response post(String path, Object body, String token) {
        return send("POST", path, body, token, null);
    }

    public Response put(String path, Object body, String token) {
        return send("PUT", path, body, token, null);
    }

    public Response patch(String path, Object body, String token) {
        return send("PATCH", path, body, token, null);
    }

    public Response send(String method, String path, Object body, String token, Map<String, String> headers) {
        try {
            HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(baseUrl + path))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                            : HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)));
            if (token != null) {
                builder.header("Authorization", "Bearer " + token);
            }
            if (headers != null) {
                headers.forEach(builder::header);
            }
            HttpResponse<String> response = http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
            JsonNode json = response.body() == null || response.body().isBlank() ? null
                    : mapper.readTree(response.body());
            return new Response(response.statusCode(), json);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }

    public String login(String username, String password) {
        Response r = post("/api/v1/auth/login", Map.of("username", username, "password", password), null);
        if (r.status() != 200) {
            throw new IllegalStateException("login failed: " + r);
        }
        return r.body().at("/data/accessToken").asText();
    }

    /** Raw response (e.g. a PDF). */
    public Binary binary(String method, String path, Object body, String token) {
        return binary(method, path, body, token, null);
    }

    /** Raw response with an explicit Accept header (null: the HTTP client's default). */
    public Binary binary(String method, String path, Object body, String token, String accept) {
        try {
            HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(baseUrl + path))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "application/json")
                    .method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                            : HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)));
            if (token != null) {
                builder.header("Authorization", "Bearer " + token);
            }
            if (accept != null) {
                builder.header("Accept", accept);
            }
            HttpResponse<byte[]> response = http.send(builder.build(), HttpResponse.BodyHandlers.ofByteArray());
            return new Binary(response.statusCode(),
                    response.headers().firstValue("Content-Type").orElse(""), response.body());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }

    public record Binary(int status, String contentType, byte[] body) {
    }

    public record Response(int status, JsonNode body) {

        public String errorCode() {
            return body == null ? null : body.at("/error/code").asText(null);
        }

        public JsonNode data() {
            return body.get("data");
        }
    }
}
