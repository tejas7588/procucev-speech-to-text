package com.procucev.speech.controller;
import com.fasterxml.jackson.databind.JsonNode;
import com.procucev.speech.model.Transcription;
import com.procucev.speech.repo.TranscriptionRepository;
import com.procucev.speech.service.WhisperClient;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.Map;
@RestController
@RequestMapping("/api/transcriptions")
public class TranscriptionController {
  private final TranscriptionRepository repo;
  private final WhisperClient whisper;
  public TranscriptionController(TranscriptionRepository repo, WhisperClient whisper){this.repo=repo;this.whisper=whisper;}

  @PostMapping("/transcribe")
  public ResponseEntity<?> transcribe(@RequestParam("audio") MultipartFile audio,
                                      @RequestParam(value="language", required=false) String language) {
    try {
      JsonNode result=whisper.transcribe(audio,language);
      Transcription t=new Transcription();
      t.setTitle("Recording - "+java.time.LocalDateTime.now().toString().replace('T',' '));
      t.setText(result.path("text").asText(""));
      t.setDetectedLanguage(result.path("language").asText("unknown"));
      return ResponseEntity.ok(repo.save(t));
    } catch(Exception e){ return ResponseEntity.status(502).body(Map.of("error","Transcription service error","detail",e.getMessage()==null?"Unknown error":e.getMessage())); }
  }
  @GetMapping public List<Transcription> all(){return repo.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC,"createdAt"));}
  @GetMapping("/{id}") public ResponseEntity<Transcription> get(@PathVariable Long id){return repo.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());}
  @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable Long id,@RequestBody Map<String,String> body){
    return repo.findById(id).map(t->{ if(body.containsKey("title")) t.setTitle(body.get("title")); if(body.containsKey("text")) t.setText(body.get("text")); return ResponseEntity.ok(repo.save(t)); }).orElse(ResponseEntity.notFound().build());
  }
  @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){ if(!repo.existsById(id)) return ResponseEntity.notFound().build(); repo.deleteById(id); return ResponseEntity.noContent().build(); }
}
