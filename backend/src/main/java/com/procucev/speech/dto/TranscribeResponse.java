package com.procucev.speech.dto;
public record TranscribeResponse(String text, String language, Double language_probability, Double duration) {}
