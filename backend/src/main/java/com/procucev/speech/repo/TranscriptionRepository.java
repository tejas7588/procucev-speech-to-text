package com.procucev.speech.repo;
import com.procucev.speech.model.Transcription;
import org.springframework.data.jpa.repository.JpaRepository;
public interface TranscriptionRepository extends JpaRepository<Transcription, Long> {}
