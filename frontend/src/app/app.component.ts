import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranscriptionService, Transcript } from './transcription.service';

@Component({
  selector:'app-root', standalone:true, imports:[CommonModule,FormsModule,DatePipe],
  template:`
  <main class="shell">
    <header><div class="brand"><span class="logo">S</span><div><b>Speech Studio</b><small>Multilingual AI transcription</small></div></div><span class="pill">● Whisper AI</span></header>
    <section class="hero"><div><p class="eyebrow">PROCUCEV · AI HIRING ASSIGNMENT</p><h1>Your voice,<br><em>in every language.</em></h1><p class="sub">Speak naturally in Hindi, English, or a mix of both. Your words are transcribed and saved securely in your history.</p></div>
      <div class="orb"><span>🎙</span><i></i></div></section>
    <section class="workspace">
      <div class="panel recorder">
        <div class="panel-head"><div><h2>Live transcription</h2><p>Record a short audio clip to transcribe it</p></div><span class="live" [class.active]="recording">{{recording?'● RECORDING':'● READY'}}</span></div>
        <div class="record-area"><button class="mic" [class.recording]="recording" (click)="toggleRecord()" [disabled]="busy">{{recording?'■':'🎙'}}</button><b>{{recording?'Listening to you...':'Tap to start speaking'}}</b><small>{{recording?'Tap stop when you finish':'Allow microphone access when prompted'}}</small></div>
        <div class="wave"><span *ngFor="let h of bars" [style.height.px]="h"></span></div>
        <div class="hint">🌐 Automatic language detection · Hindi + English supported</div>
        <div *ngIf="error" class="error">{{error}}</div>
        <div *ngIf="busy" class="working">Transcribing with Whisper AI…</div>
      </div>
      <div class="panel preview"><div class="panel-head"><div><h2>Latest transcript</h2><p>Your recognized speech appears here</p></div></div>
        <div class="transcript">{{liveText || latestText || 'Your transcription will appear here as you speak.'}}</div>
        <div class="preview-foot"><span>{{latestText.length}} characters</span><button class="secondary" (click)="copyLatest()" [disabled]="!latestText">Copy text</button></div>
      </div>
    </section>
    <section class="history panel">
      <div class="panel-head"><div><h2>Transcription history</h2><p>{{items.length}} saved recordings · Edit or delete anytime</p></div><button class="secondary" (click)="load()">↻ Refresh</button></div>
      <div *ngIf="items.length===0" class="empty">No saved transcriptions yet. Record your first clip above.</div>
      <article class="history-item" *ngFor="let item of items">
        <div class="item-main" *ngIf="editingId!==item.id"><div class="item-title">{{item.title}}</div><p>{{item.text}}</p><small>{{item.createdAt | date:'medium'}} · {{item.detectedLanguage || 'unknown language'}}</small></div>
        <div class="edit-form" *ngIf="editingId===item.id"><input [(ngModel)]="editTitle" aria-label="Title"><textarea [(ngModel)]="editText" aria-label="Transcript text"></textarea><button class="primary" (click)="saveEdit(item.id)">Save</button><button class="secondary" (click)="editingId=null">Cancel</button></div>
        <div class="actions" *ngIf="editingId!==item.id"><button class="text-btn" (click)="edit(item)">Edit</button><button class="text-btn danger" (click)="remove(item.id)">Delete</button></div>
      </article>
    </section>
    <footer>Built with Angular · Spring Boot · Faster-Whisper · MySQL</footer>
  </main>`
})
export class AppComponent implements OnInit, OnDestroy {
  private api=inject(TranscriptionService);
  items:Transcript[]=[]; recording=false; busy=false; latestText=''; liveText=''; error=''; recorder?:MediaRecorder; chunks:BlobPart[]=[]; speech?: any; committedSpeech='';
  editingId:number|null=null; editTitle=''; editText='';
  bars=[8,13,18,11,24,16,10,20,14,8,17,23,12,18,9,15,22,10,17,12];
  ngOnInit(){this.load();}
  ngOnDestroy(){if(this.recorder && this.recording)this.recorder.stop();}
  load(){this.api.list().subscribe({next:v=>this.items=v,error:()=>this.error='Could not load history. Check that the backend is running.'});}
  async toggleRecord(){
    this.error='';
    if(this.recording){this.recorder?.stop();this.recording=false;return;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      this.chunks=[]; this.liveText=''; this.committedSpeech=''; this.recorder=new MediaRecorder(stream);
      const SpeechRecognitionCtor=(window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if(SpeechRecognitionCtor){
        this.speech=new SpeechRecognitionCtor(); this.speech.continuous=true; this.speech.interimResults=true;
        this.speech.lang='en-IN';
        this.speech.onresult=(event:any)=>{
          let interim='';
          for(let i=event.resultIndex;i<event.results.length;i++){
            const part=event.results[i][0].transcript;
            if(event.results[i].isFinal) this.committedSpeech+=part+' '; else interim+=part;
          }
          this.liveText=(this.committedSpeech+interim).trim();
        };
        try{this.speech.start();}catch{}
      }
      this.recorder.ondataavailable=e=>{if(e.data.size)this.chunks.push(e.data);};
      this.recorder.onstop=()=>{
        try{this.speech?.stop();}catch{}
        stream.getTracks().forEach(t=>t.stop());
        const blob=new Blob(this.chunks,{type:this.recorder?.mimeType||'audio/webm'});
        if(blob.size){this.busy=true;this.api.transcribe(blob).subscribe({next:t=>{this.latestText=t.text;this.liveText=t.text;this.busy=false;this.load();},error:err=>{this.error=err?.error?.detail||'Transcription failed. Please try again.';this.busy=false;}});}
      };
      this.recorder.start();this.recording=true;
    }catch(e){this.error='Microphone access was blocked or is unavailable. Use HTTPS or localhost and allow microphone access.';}
  }
  edit(t:Transcript){this.editingId=t.id;this.editTitle=t.title;this.editText=t.text;}
  saveEdit(id:number){this.api.update(id,{title:this.editTitle,text:this.editText}).subscribe({next:()=>{this.editingId=null;this.load();},error:()=>this.error='Could not save changes.'});}
  remove(id:number){if(!confirm('Delete this transcription?'))return;this.api.delete(id).subscribe({next:()=>this.load(),error:()=>this.error='Could not delete transcription.'});}
  copyLatest(){navigator.clipboard?.writeText(this.latestText);}
}
