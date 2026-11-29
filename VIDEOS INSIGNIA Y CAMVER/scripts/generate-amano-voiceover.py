import asyncio
import os
import edge_tts

OUT_DIR = os.path.join("public", "assets", "voiceover")
os.makedirs(OUT_DIR, exist_ok=True)

# Voz neural chilena/latinoamericana entusiasta, clara y lúdica
VOICE = "es-CL-CatalinaNeural"

SCENES = [
    {
        "file": "amano-s1.mp3",
        "text": "¡Ey! ¿Tienes papel y lápiz a mano? ¡Todo gran diseño empieza con un trazo!",
        "rate": "+8%",
        "pitch": "+4Hz",
    },
    {
        "file": "amano-s2.mp3",
        "text": "¡Te presentamos la categoría A Mano! Usa lápices, plumones, pintura y toda tu creatividad.",
        "rate": "+7%",
        "pitch": "+4Hz",
    },
    {
        "file": "amano-s3.mp3",
        "text": "¡Participar es súper fácil! Uno: dibuja en papel. Dos: crea tu insignia Cámver dos mil veintisiete. ¡Y tres: tómale una buena foto!",
        "rate": "+10%",
        "pitch": "+4Hz",
    },
    {
        "file": "amano-s4.mp3",
        "text": "Sin programas complicados... ¡cien por ciento pulso, alma y tu talento scout!",
        "rate": "+6%",
        "pitch": "+4Hz",
    },
    {
        "file": "amano-s5.mp3",
        "text": "¡Haz que tu trazo sea historia! Sube hoy tu foto a la página oficial y participa.",
        "rate": "+8%",
        "pitch": "+4Hz",
    },
]

async def main():
    for s in SCENES:
        out_path = os.path.join(OUT_DIR, s["file"])
        communicate = edge_tts.Communicate(
            text=s["text"],
            voice=VOICE,
            rate=s["rate"],
            pitch=s["pitch"],
        )
        await communicate.save(out_path)
        print(f"Generated: {out_path} ({os.path.getsize(out_path)} bytes)")

if __name__ == "__main__":
    asyncio.run(main())

