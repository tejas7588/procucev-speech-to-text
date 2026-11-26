# Procucev Speech-to-Text (Angular + Spring Boot + Python Whisper)

A multilingual speech-to-text MVP with:
- Angular UI: microphone recording, browser speech-recognition interim preview when supported, Whisper final transcription, saved transcript history, CRUD.
- Spring Boot REST API: transcript persistence and CRUD.
- Python FastAPI + faster-whisper: audio transcription service.
- MySQL persistence.

> "Real-time" note: this MVP records short audio chunks and transcribes them sequentially. It gives near-real-time updates, not word-level streaming. For production-grade streaming, use a streaming ASR engine and WebSocket transport.

## Architecture

Angular (MediaRecorder) -> Spring Boot `/api/transcriptions/transcribe` -> Python Whisper `/transcribe` -> MySQL
Angular -> Spring Boot CRUD `/api/transcriptions`

## Requirements
- Java 17+
- Maven 3.9+
- Python 3.10+
- Node.js 20+ and Angular CLI 18+
- Docker + Docker Compose (recommended)
- MySQL 8 (or use Compose)

## 1. Run everything with Docker Compose

```bash
docker compose up --build
```

Then:
- Angular UI: http://localhost:4200
- Spring API: http://localhost:8090/api/transcriptions
- Python ASR health: http://localhost:8001/health

The first Whisper run downloads the selected model. Set `WHISPER_MODEL=base` for lower resource use or `small` for better accuracy.

## 2. Run services locally

### Python ASR
```bash
cd whisper-service
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8001 --reload
```

### Spring Boot
```bash
cd backend
mvn spring-boot:run
```

### Angular
```bash
cd frontend
npm install
npm start
```

## API
- `POST /api/transcriptions/transcribe` multipart `audio` and optional `language` (e.g. `hi`, `en`; omit for auto-detect)
- `GET /api/transcriptions`
- `GET /api/transcriptions/{id}`
- `PUT /api/transcriptions/{id}` JSON `{ "title": "...", "text": "..." }`
- `DELETE /api/transcriptions/{id}`

## Deployment guide
Deploy the three services separately:
1. MySQL: managed MySQL (Railway, Aiven, AWS RDS). Create database `speechdb`.
2. Python service: deploy `whisper-service` as a Docker web service. Set `WHISPER_MODEL=base`. Expose port 8001.
3. Spring Boot: deploy `backend` as a Docker web service. Configure:
   - `SPRING_DATASOURCE_URL=jdbc:mysql://<host>:3306/speechdb?useSSL=true&allowPublicKeyRetrieval=true&serverTimezone=UTC`
   - `SPRING_DATASOURCE_USERNAME`
   - `SPRING_DATASOURCE_PASSWORD`
   - `WHISPER_SERVICE_URL=https://<python-service-host>`
   - `CORS_ALLOWED_ORIGINS=https://<angular-host>`
4. Angular: deploy `frontend` as a static site. Set `src/environments/environment.prod.ts` `apiBaseUrl` to the deployed Spring Boot URL plus `/api`.
5. Enable HTTPS. Browser microphone access requires HTTPS (except localhost).
6. Add authentication, request limits, file scanning, retention policy, and observability before production use.

## GitHub
```bash
git init
git add .
git commit -m "Build multilingual speech-to-text application"
git branch -M main
git remote add origin https://github.com/<your-username>/procucev-speech-to-text.git
git push -u origin main
```

## Known limitations / improvements
- Chunked transcription can introduce small gaps between chunks; current UI joins recognized chunks.
- Browser `MediaRecorder` codec support varies. The API accepts common audio formats supported by FFmpeg/faster-whisper.
- For true low-latency streaming, replace chunk uploads with WebSocket streaming and a streaming ASR model.
- No login is included in this assessment MVP. Add user ownership before exposing publicly.

