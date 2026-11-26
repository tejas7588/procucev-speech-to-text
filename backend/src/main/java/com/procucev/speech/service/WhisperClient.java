package com.procucev.speech.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

@Service
public class WhisperClient {

    private final RestClient client;
    private final ObjectMapper mapper = new ObjectMapper();

    public WhisperClient(@Value("${whisper.service-url}") String url) {
        this.client = RestClient.builder()
                .baseUrl(url)
                .build();
    }

    public JsonNode transcribe(MultipartFile audio, String language) throws Exception {

        String filename = audio.getOriginalFilename() == null
                ? "recording.webm"
                : audio.getOriginalFilename();

        ByteArrayResource resource = new ByteArrayResource(audio.getBytes());

        MultipartBodyBuilder builder = new MultipartBodyBuilder();

        builder.part("audio", resource)
                .filename(filename)
                .contentType(MediaType.APPLICATION_OCTET_STREAM);

        if (language != null && !language.isBlank()) {
            builder.part("language", language);
        }

        String response = client.post()
                .uri("/transcribe")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(builder.build())
                .retrieve()
                .body(String.class);

        return mapper.readTree(response);
    }
}