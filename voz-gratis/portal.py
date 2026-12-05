"""Portal local de voz gratis con Chatterbox (Resemble AI, licencia MIT).

Abre http://localhost:7860 en tu navegador: subes (o grabas) unos segundos de TU voz,
escribes un texto y el portal lo lee con esa voz. Todo corre en tu computador: no se
sube nada a internet (solo la primera vez se descarga el modelo de Hugging Face).

Uso:  python portal.py            (o los scripts iniciar.sh / iniciar.bat)
"""
import base64
import hashlib
import io
import json
import os
import re
import sys
import tempfile
import threading
import time
import traceback
import warnings
import webbrowser
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import numpy as np
import soundfile as sf

# aviso interno de la marca de agua (usa pkg_resources); no le sirve a quien usa el portal
warnings.filterwarnings("ignore", message="pkg_resources is deprecated")
warnings.filterwarnings("ignore", category=FutureWarning)

RAIZ = Path(__file__).resolve().parent
SALIDA = RAIZ / "audios"
PUERTO = int(os.environ.get("PUERTO", "7860"))
PAUSA = 0.3  # segundos de silencio entre frases

_modelo = None
_bloqueo = threading.Lock()
_ref_preparada = None  # huella del audio de referencia ya cargado en el modelo
_estado = {"fase": "listo", "hecho": 0, "total": 0}
# Para el porcentaje y el tiempo que falta: se cuenta por caracteres, no por frases,
# porque una frase larga tarda mucho más que una corta.
_lectura = {"inicio": 0.0, "inicio_frase": 0.0, "chars_total": 0, "chars_hecho": 0, "chars_frase": 0}
_ritmo_previo = None  # segundos por carácter medidos en la generación anterior


def estado_publico():
    """Estado para la barra: añade porcentaje y segundos que faltan (None si aún no se sabe)."""
    e = dict(_estado, porcentaje=None, restante=None, problemas=_problemas)
    if _estado["fase"] != "leyendo" or not _lectura["chars_total"]:
        return e
    ahora = time.time()
    hecho, total, frase = _lectura["chars_hecho"], _lectura["chars_total"], _lectura["chars_frase"]
    ritmo = (_lectura["inicio_frase"] - _lectura["inicio"]) / hecho if hecho else _ritmo_previo
    if ritmo:
        # dentro de la frase actual se avanza según lo que suele tardar, sin pasar del 95 %
        dentro = min((ahora - _lectura["inicio_frase"]) / (ritmo * frase), 0.95) if frase else 0
        avance = hecho + dentro * frase
        e["restante"] = round(ritmo * (total - avance))
    else:
        avance = hecho
    e["porcentaje"] = round(100 * avance / total)
    return e


IDIOMAS = {"es", "en", "pt"}
MAX_TEXTO = 5000  # caracteres por generación
MAX_SUBIDA = 60 * 1024 * 1024  # 60 MB de audio de referencia
MARCA = {"logo-skillruta.png": "image/png", "caricatura.png": "image/png", "Outfit-Variable.ttf": "font/ttf"}
_problemas = []  # lo que falla en la instalación, para mostrarlo en el portal


def comprobar():
    """Revisa la instalación antes de abrir el portal y devuelve los problemas en palabras sencillas."""
    problemas = []
    if sys.version_info < (3, 10):
        problemas.append(f"Tu Python es el {sys.version.split()[0]} y Chatterbox necesita el 3.10 o más nuevo (mejor el 3.11).")
    try:
        import torch  # noqa: F401
    except Exception:
        problemas.append("No está instalado PyTorch. Cierra el portal, borra la carpeta .venv y vuelve a abrir iniciar.sh (iniciar.bat en Windows).")
    try:
        import perth

        if perth.PerthImplicitWatermarker is None:
            raise ImportError
    except Exception:
        problemas.append("Falla la marca de agua de Chatterbox (resemble-perth). Suele ser una versión nueva de setuptools: "
                         "borra la carpeta .venv y vuelve a abrir iniciar.sh (iniciar.bat en Windows), que ya instala la versión correcta.")
    try:
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS  # noqa: F401
    except Exception as e:
        problemas.append(f"No se pudo cargar Chatterbox ({type(e).__name__}). Borra la carpeta .venv y vuelve a abrir iniciar.sh (iniciar.bat en Windows).")
    return problemas


def explicar(e: Exception) -> str:
    """Convierte un error técnico en un mensaje que se entiende y dice qué hacer."""
    texto = f"{type(e).__name__}: {e}".lower()
    if isinstance(e, MemoryError) or "out of memory" in texto or "outofmemory" in texto:
        return "Tu computador se quedó sin memoria. Cierra otros programas pesados o genera un texto más corto."
    if isinstance(e, OSError) and getattr(e, "errno", None) == 28:
        return "No queda espacio en el disco. Libera unos gigas y vuelve a intentarlo."
    if any(p in texto for p in ("connection", "max retries", "timed out", "localentrynotfound", "offline", "resolve host", "name or service")):
        return "No se pudo descargar el modelo. La primera vez necesitas internet (son unos 3 GB); después funciona sin conexión."
    if ("nonetype" in texto and "callable" in texto) or "perth" in texto or "pkg_resources" in texto:
        return "Falla la marca de agua de Chatterbox. Cierra el portal, borra la carpeta .venv y vuelve a abrir iniciar.sh (iniciar.bat en Windows)."
    if "libsndfile" in texto or "format not recognised" in texto or "error opening" in texto:
        return "No pude leer tu audio de referencia. Prueba con un wav o un mp3, o grábalo en el portal."
    if re.search(r"\bmps\b", texto):
        return "Falló la aceleración de tu Mac (MPS). Cierra el portal y ábrelo así: PYTORCH_ENABLE_MPS_FALLBACK=1 ./iniciar.sh"
    return f"Algo falló al generar ({type(e).__name__}). En la ventana de la terminal está el detalle; si se repite, cierra y vuelve a abrir el portal."


def dispositivo():
    import torch

    if torch.cuda.is_available():
        return "cuda"
    # En los Mac con chip M, medimos que la CPU va el doble de rápido que la aceleración MPS
    # para este modelo, con la misma calidad. Quien quiera probar MPS: DISPOSITIVO=mps ./iniciar.sh
    pedido = os.environ.get("DISPOSITIVO", "").lower()
    if pedido == "mps" and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def modelo():
    """Carga Chatterbox Multilingual una sola vez (la primera vez lo descarga)."""
    global _modelo
    if _modelo is None:
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS

        _estado["fase"] = "cargando el modelo (la primera vez lo descarga)"
        inicio = time.time()
        _modelo = ChatterboxMultilingualTTS.from_pretrained(device=dispositivo())
        print(f"Modelo cargado en {dispositivo()} en {time.time() - inicio:.0f} s", flush=True)
    return _modelo


def frases(texto):
    """Parte el texto en frases cortas: el modelo lee mejor de a una."""
    texto = re.sub(r"\s+", " ", texto).strip()
    trozos = re.split(r"(?<=[.!?¿¡…])\s+", texto)
    salida = []
    for t in trozos:
        # si una frase es muy larga, se corta por comas
        while len(t) > 260:
            corte = t.rfind(",", 0, 260)
            corte = corte if corte > 60 else 260
            salida.append(t[: corte + 1].strip())
            t = t[corte + 1 :].strip()
        if t:
            salida.append(t)
    return salida


def recortar(audio, sr, umbral_db=-45.0):
    """Quita el silencio del principio y del final de cada frase."""
    nivel = 20 * np.log10(np.abs(audio) + 1e-9)
    sonido = np.where(nivel > umbral_db)[0]
    if not len(sonido):
        return audio
    margen = int(0.02 * sr)
    audio = audio[max(0, sonido[0] - margen) : sonido[-1] + margen].copy()
    # fundido corto en los bordes: sin él, al unir frases se oye un clic
    n = min(int(0.01 * sr), len(audio) // 2)
    if n:
        rampa = np.linspace(0, 1, n, dtype=audio.dtype)
        audio[:n] *= rampa
        audio[-n:] *= rampa[::-1]
    return audio


def masterizar(audio, sr):
    """Deja el volumen como el de un video de YouTube (-16 LUFS) sin que los picos pasen de -1 dB."""
    try:
        import pyloudnorm

        medida = pyloudnorm.Meter(sr).integrated_loudness(audio)
        if np.isfinite(medida):
            audio = pyloudnorm.normalize.loudness(audio, medida, -16.0)
    except Exception:  # si falla la medida, se deja como salió
        pass
    techo = 10 ** (-1 / 20)
    pico = np.abs(audio).max() + 1e-9
    if pico > techo:  # limitador suave: solo baja lo que se pasa
        audio = np.tanh(audio / techo) * techo
    return audio.astype(np.float32)


def limpiar_referencia(ref_wav: bytes) -> str:
    """Deja la voz de referencia lista para el modelo y la guarda en un wav temporal.

    Chatterbox solo escucha los primeros 6 s (acento y pronunciación) y los primeros 10 s (timbre).
    Por eso se quitan los silencios del principio y del final y se acortan las pausas largas:
    así esos segundos son solo tu voz. También se quita el zumbido grave y se deja el volumen parejo.
    """
    import librosa
    from scipy.signal import butter, sosfilt

    audio, sr = sf.read(io.BytesIO(ref_wav), dtype="float32", always_2d=True)
    audio = audio.mean(axis=1)
    if sr != 24000:
        audio = librosa.resample(audio, orig_sr=sr, target_sr=24000)
        sr = 24000
    audio = sosfilt(butter(4, 70, "highpass", fs=sr, output="sos"), audio).astype(np.float32)
    tramos = librosa.effects.split(audio, top_db=35, frame_length=1024, hop_length=256)
    if len(tramos):
        hueco = np.zeros(int(0.15 * sr), dtype=np.float32)
        partes = []
        for a, b in tramos:
            partes += [audio[max(0, a - int(0.03 * sr)) : b + int(0.03 * sr)], hueco]
        audio = np.concatenate(partes[:-1])
    nivel = np.sqrt(np.mean(audio**2)) + 1e-9
    audio = np.clip(audio * (0.08 / nivel), -0.98, 0.98)  # unos -22 dBFS de media
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        sf.write(f.name, audio, sr)
        return f.name


def generar(ref_wav: bytes, texto: str, emocion: float, parecido: float, idioma: str):
    global _ref_preparada
    import torch

    m = modelo()
    huella = hashlib.sha1(ref_wav + f"{emocion}".encode()).hexdigest()
    if huella != _ref_preparada:
        _estado["fase"] = "escuchando tu voz de referencia"
        ruta = limpiar_referencia(ref_wav)
        _ref_preparada = None
        try:
            m.prepare_conditionals(ruta, exaggeration=emocion)
        finally:
            os.unlink(ruta)
        _ref_preparada = huella
    torch.manual_seed(7)
    lista = frases(texto)
    global _ritmo_previo
    ahora = time.time()
    _lectura.update(inicio=ahora, inicio_frase=ahora, chars_total=sum(len(f) for f in lista),
                    chars_hecho=0, chars_frase=len(lista[0]) if lista else 0)
    _estado.update(fase="leyendo", hecho=0, total=len(lista))
    pausa = np.zeros(int(m.sr * PAUSA), dtype=np.float32)
    partes = []
    for k, frase in enumerate(lista):
        onda = m.generate(frase, language_id=idioma, exaggeration=emocion, cfg_weight=parecido)
        partes.append(recortar(onda.squeeze(0).cpu().numpy(), m.sr))
        if k < len(lista) - 1:
            partes.append(pausa)
        _estado["hecho"] = k + 1
        _lectura["chars_hecho"] += len(frase)
        _lectura["inicio_frase"] = time.time()
        _lectura["chars_frase"] = len(lista[k + 1]) if k + 1 < len(lista) else 0
        print(f"  frase {k + 1}/{len(lista)}", flush=True)
    if _lectura["chars_total"]:
        _ritmo_previo = (time.time() - _lectura["inicio"]) / _lectura["chars_total"]
    audio = np.concatenate(partes) if partes else np.zeros(1, dtype=np.float32)
    audio = masterizar(audio, m.sr)
    SALIDA.mkdir(exist_ok=True)
    nombre = datetime.now().strftime("voz-%Y%m%d-%H%M%S.wav")
    sf.write(SALIDA / nombre, audio, m.sr)
    _estado["fase"] = "listo"
    return nombre, len(audio) / m.sr


class Portal(BaseHTTPRequestHandler):
    def log_message(self, *args):  # sin ruido en la terminal
        pass

    def responder(self, codigo, cuerpo: bytes, tipo="application/json"):
        self.send_response(codigo)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            self.responder(200, (RAIZ / "portal.html").read_bytes(), "text/html; charset=utf-8")
        elif self.path == "/estado":
            self.responder(200, json.dumps(estado_publico()).encode())
        elif self.path.startswith("/audios/"):
            archivo = SALIDA / Path(self.path).name
            if archivo.exists():
                self.responder(200, archivo.read_bytes(), "audio/wav")
            else:
                self.responder(404, b"{}")
        elif self.path.startswith("/marca/") and Path(self.path).name in MARCA:
            nombre = Path(self.path).name
            self.responder(200, (RAIZ / "marca" / nombre).read_bytes(), MARCA[nombre])
        elif self.path == "/historial":
            lista = sorted(SALIDA.glob("voz-*.wav"), reverse=True)[:20] if SALIDA.exists() else []
            self.responder(200, json.dumps([a.name for a in lista]).encode())
        else:
            self.responder(404, b"{}")

    def error(self, codigo, mensaje):
        self.responder(codigo, json.dumps({"error": mensaje}).encode())

    def do_POST(self):
        if self.path != "/generar":
            return self.responder(404, b"{}")
        if _problemas:
            return self.error(503, "La instalación tiene un problema: " + " ".join(_problemas))
        largo = int(self.headers.get("Content-Length") or 0)
        if largo > MAX_SUBIDA:
            return self.error(413, "Tu audio de referencia es muy pesado. Usa uno de 10 a 20 segundos.")
        try:
            datos = json.loads(self.rfile.read(largo))
            texto = (datos.get("texto") or "").strip()
            idioma = datos.get("idioma", "es")
            if not texto:
                return self.error(400, "Escribe un texto.")
            if len(texto) > MAX_TEXTO:
                return self.error(400, f"El texto tiene {len(texto)} caracteres y el máximo es {MAX_TEXTO}. Genéralo por partes.")
            if idioma not in IDIOMAS:
                return self.error(400, "Ese idioma no está en la lista.")
            if not datos.get("voz"):
                return self.error(400, "Primero sube o graba tu voz de referencia.")
            ref = base64.b64decode(datos["voz"].split(",")[-1])
            try:  # se comprueba que el audio se pueda leer antes de pasarlo al modelo
                info = sf.info(io.BytesIO(ref))
            except Exception:
                return self.error(400, "No pude leer tu audio de referencia. Prueba con un wav o un mp3, o grábalo en el portal.")
            if info.duration < 3:
                return self.error(400, "Tu audio de referencia dura menos de 3 segundos. Graba entre 10 y 20.")
            emocion = min(max(float(datos.get("emocion", 0.5)), 0.25), 1.5)
            parecido = min(max(float(datos.get("parecido", 0.5)), 0.0), 1.0)
        except (ValueError, KeyError, TypeError):
            return self.error(400, "La petición llegó incompleta. Recarga la página e inténtalo otra vez.")
        try:
            with _bloqueo:
                nombre, segundos = generar(ref, texto, emocion, parecido, idioma)
            self.responder(200, json.dumps({"audio": f"/audios/{nombre}", "segundos": round(segundos, 1)}).encode())
        except Exception as e:  # se muestra en el portal sin cerrar el servidor; el detalle, en la terminal
            _estado["fase"] = "listo"
            traceback.print_exc()
            self.error(500, explicar(e))


if __name__ == "__main__":
    url = f"http://localhost:{PUERTO}"
    print("Reviso la instalación…", flush=True)
    _problemas.extend(comprobar())
    for p in _problemas:
        print("⚠️ ", p, flush=True)
    try:
        servidor = ThreadingHTTPServer(("127.0.0.1", PUERTO), Portal)
    except OSError:
        print(f"El puerto {PUERTO} ya está ocupado: quizá el portal ya está abierto en {url}.\n"
              f"Ciérralo, o abre este en otro puerto: PUERTO=7861 ./iniciar.sh", flush=True)
        sys.exit(1)
    print(f"Portal de voz gratis en {url}  (Ctrl+C para cerrarlo)", flush=True)
    if "--sin-navegador" not in sys.argv:
        threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nPortal cerrado.")
