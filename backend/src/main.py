import os
import asyncio
import uuid
import base64
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import OpenAI  # <--- NOVA LIB OPENAI
from moviepy import * # MoviePy 2.0
from gtts import gTTS
from PIL import Image

# Load environment variables
load_dotenv()

app = FastAPI()

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Directories
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMP_DIR = os.path.join(BASE_DIR, "temp")
OUTPUT_DIR = os.path.join(BASE_DIR, "output")
os.makedirs(TEMP_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

app.mount("/videos", StaticFiles(directory=OUTPUT_DIR), name="videos")

# --- Types ---

class Scene(BaseModel):
    id: int
    text: str
    visualPrompt: str

class ScriptData(BaseModel):
    title: str
    content: str
    scenes: List[Scene]

class RenderRequest(BaseModel):
    script: ScriptData
    aspectRatio: str 
    captionStyle: str

class RenderResponse(BaseModel):
    video_url: str
    status: str

# --- Helpers ---

def generate_image(prompt: str, aspect_ratio: str, output_path: str):
    """
    Gera imagem usando OpenAI DALL-E 3.
    """
    try:
        api_key = os.environ.get("API_KEY")
        if not api_key:
            raise Exception("API_KEY not found in .env")

        # Inicializa cliente OpenAI
        client = OpenAI(api_key=api_key)
        
        # Mapeamento para resoluções nativas do DALL-E 3
        # 9:16 -> 1024x1792 (Vertical)
        # 16:9 -> 1792x1024 (Horizontal)
        size_map = "1024x1792" if aspect_ratio == "9:16" else "1792x1024"
        
        print(f"🎨 Generating DALL-E 3 image: {size_map}...")

        response = client.images.generate(
            model="dall-e-3",
            prompt=prompt,
            size=size_map,
            quality="standard",
            n=1,
            response_format="b64_json" # Recebe os dados direto, sem link
        )
        
        # Decodifica e salva
        if response.data:
            image_data = base64.b64decode(response.data[0].b64_json)
            with open(output_path, "wb") as f:
                f.write(image_data)
            return True

    except Exception as e:
        print(f"❌ OpenAI Gen Error: {e}")
        # Fallback: Cria imagem colorida sólida se a API falhar ou acabar os créditos
        from PIL import Image
        import random
        w, h = (1080, 1920) if aspect_ratio == "9:16" else (1920, 1080)
        color = (random.randint(20, 50), random.randint(20, 50), random.randint(50, 100))
        img = Image.new('RGB', (w, h), color=color)
        img.save(output_path)
        return True
    
    return False

def generate_audio(text: str, output_path: str):
    try:
        tts = gTTS(text=text, lang='en', slow=False)
        tts.save(output_path)
        return True
    except Exception as e:
        print(f"Audio Gen Error: {e}")
        return False

# --- Endpoints ---

@app.post("/generate_video", response_model=RenderResponse)
async def generate_video(request: RenderRequest):
    session_id = str(uuid.uuid4())
    session_dir = os.path.join(TEMP_DIR, session_id)
    os.makedirs(session_dir, exist_ok=True)
    
    video_clips = []
    
    print(f"🎬 Starting render: {session_id} | {len(request.script.scenes)} scenes")

    try:
        # Process scenes
        for scene in request.script.scenes:
            print(f"   Processing Scene {scene.id}...")
            
            img_path = os.path.join(session_dir, f"scene_{scene.id}.jpg")
            audio_path = os.path.join(session_dir, f"scene_{scene.id}.mp3")
            
            # 1. Audio (gTTS)
            generate_audio(scene.text, audio_path)
            
            # 2. Imagem (DALL-E 3)
            # Removemos o 'await' pois a biblioteca oficial openai v1 é síncrona por padrão
            generate_image(scene.visualPrompt, request.aspectRatio, img_path)
            
            # 3. Montagem (MoviePy 2.0)
            if os.path.exists(audio_path) and os.path.exists(img_path):
                audio_clip = AudioFileClip(audio_path)
                
                # Sintaxe v2.0
                image_clip = ImageClip(img_path).with_duration(audio_clip.duration)
                image_clip = image_clip.with_audio(audio_clip)
                
                # Adiciona à lista
                video_clips.append(image_clip)

        if not video_clips:
            raise HTTPException(status_code=500, detail="Failed to generate clips")

        # 4. Concatena
        final_video = concatenate_videoclips(video_clips, method="compose")
        
        output_filename = f"{session_id}.mp4"
        output_path = os.path.join(OUTPUT_DIR, output_filename)
        
        final_video.write_videofile(
            output_path, 
            fps=24, 
            codec="libx264", 
            audio_codec="aac",
            temp_audiofile=os.path.join(session_dir, "temp-audio.m4a"),
            remove_temp=True
        )
        
        video_url = f"http://localhost:8000/videos/{output_filename}"
        return RenderResponse(video_url=video_url, status="completed")

    except Exception as e:
        print(f"🔥 Critical Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)