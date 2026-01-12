from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import shutil
import os
import tempfile
from omr import process
import json

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/process-exam")
async def process_exam(file: UploadFile = File(...)):
    try:

        return {
            "success": True,
            "message": "Belge algılandı ve perspektif düzeltildi.",
            "debug_image": f"data:image/jpeg;base64,{jpg_as_text}"
            # Future: add grading results here
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
