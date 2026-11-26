package com.procucev.speech.model;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="transcriptions")
public class Transcription {
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
  @Column(nullable=false) private String title;
  @Lob @Column(nullable=false, columnDefinition="LONGTEXT") private String text;
  private String detectedLanguage;
  private LocalDateTime createdAt;
  private LocalDateTime updatedAt;
  @PrePersist void onCreate(){ createdAt=LocalDateTime.now(); updatedAt=createdAt; if(title==null||title.isBlank()) title="Untitled transcription"; }
  @PreUpdate void onUpdate(){ updatedAt=LocalDateTime.now(); }
  public Long getId(){return id;} public String getTitle(){return title;} public void setTitle(String v){title=v;}
  public String getText(){return text;} public void setText(String v){text=v;}
  public String getDetectedLanguage(){return detectedLanguage;} public void setDetectedLanguage(String v){detectedLanguage=v;}
  public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getUpdatedAt(){return updatedAt;}
}
