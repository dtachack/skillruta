"""Genera la narración frase a frase con Chatterbox Multilingual y la une con pausas.

Lo llama voz/chatterbox.mjs con un JSON:
{"frases": [...], "ref": "mi-voz.wav", "salida": "x.wav", "pausa": 0.3, "exageracion": 0.5, "cfg": 0.5}
Escribe salida (wav) y salida + ".json" con la duración de cada frase (sin pausas).
"""
import json
import sys
import time

import numpy as np
import soundfile as sf
import torch
from chatterbox.mtl_tts import ChatterboxMultilingualTTS


def recortar(audio, sr, umbral_db=-45.0):
    """Quita el silencio del principio y del final de una frase; las pausas las pone este script."""
    nivel = 20 * np.log10(np.abs(audio) + 1e-9)
    sonido = np.where(nivel > umbral_db)[0]
    if not len(sonido):
        return audio
    margen = int(0.02 * sr)
    return audio[max(0, sonido[0] - margen): sonido[-1] + margen]


def dispositivo():
    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def main():
    with open(sys.argv[1], encoding="utf-8") as f:
        pedido = json.load(f)
    inicio = time.time()
    modelo = ChatterboxMultilingualTTS.from_pretrained(device=dispositivo())
    print(f"Modelo cargado en {dispositivo()} en {time.time() - inicio:.0f} s", flush=True)

    torch.manual_seed(7)
    modelo.prepare_conditionals(pedido["ref"], exaggeration=pedido["exageracion"])
    sr = modelo.sr
    pausa = np.zeros(int(sr * pedido["pausa"]), dtype=np.float32)

    partes, duraciones = [], []
    for k, frase in enumerate(pedido["frases"]):
        onda = modelo.generate(
            frase,
            language_id="es",
            exaggeration=pedido["exageracion"],
            cfg_weight=pedido["cfg"],
        )
        audio = recortar(onda.squeeze(0).cpu().numpy(), sr)
        duraciones.append(len(audio) / sr)
        partes.append(audio)
        if k < len(pedido["frases"]) - 1:
            partes.append(pausa)
        print(f"  frase {k + 1}/{len(pedido['frases'])}: {duraciones[-1]:.1f} s", flush=True)

    sf.write(pedido["salida"], np.concatenate(partes), sr)
    with open(pedido["salida"] + ".json", "w", encoding="utf-8") as f:
        json.dump({"duraciones": duraciones, "sr": sr}, f)
    print(f"Listo en {time.time() - inicio:.0f} s", flush=True)


if __name__ == "__main__":
    main()
