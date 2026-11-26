import os
import tempfile
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from faster_whisper import WhisperModel

app = FastAPI(title="Whisper Transcription Service")
model = None

def get_model():
    global model
    if model is None:
        model_name = os.getenv("WHISPER_MODEL", "base")
        device = os.getenv("WHISPER_DEVICE", "cpu")
        compute_type = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
        model = WhisperModel(model_name, device=device, compute_type=compute_type)
    return model

@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}

@app.post("/transcribe")
async def transcribe(audio: UploadFile = File(...), language: str | None = Form(default=None)):
    if not audio.filename:
        raise HTTPException(status_code=400, detail="Audio file is required")
    suffix = os.path.splitext(audio.filename)[1] or ".webm"
    data = await audio.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty audio file")
    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio file exceeds 20 MB")
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(data)
            temp_path = tmp.name
        segments, info = get_model().transcribe(
            temp_path,
            language=language or None,
            beam_size=1,
            vad_filter=True,
            task="transcribe"
        )
        text = " ".join(segment.text.strip() for segment in segments).strip()
        return {
            "text": text,
            "language": info.language,
            "language_probability": round(info.language_probability, 4),
            "duration": info.duration
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(exc)}")
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)
