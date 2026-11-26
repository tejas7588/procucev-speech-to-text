import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
export interface Transcript { id:number; title:string; text:string; detectedLanguage:string; createdAt:string; updatedAt:string; }
@Injectable({providedIn:'root'})
export class TranscriptionService {
  private http=inject(HttpClient); private base=environment.apiBaseUrl+'/transcriptions';
  list():Observable<Transcript[]>{return this.http.get<Transcript[]>(this.base);}
  transcribe(blob:Blob):Observable<Transcript>{const f=new FormData(); f.append('audio',blob,'recording.webm'); return this.http.post<Transcript>(this.base+'/transcribe',f);}
  update(id:number, data:Partial<Pick<Transcript,'title'|'text'>>):Observable<Transcript>{return this.http.put<Transcript>(`${this.base}/${id}`,data);}
  delete(id:number):Observable<void>{return this.http.delete<void>(`${this.base}/${id}`);}
}
