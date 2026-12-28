"""Genera docs/datos.js, los datos agregados que usa el dashboard.

Uso (desde cualquier carpeta):  python scripts/generar_dashboard.py
Solo exporta cifras agregadas: ningún comentario individual.
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
PROC = RAIZ / "data" / "processed"
NOMBRES = {"La Sexta": "laSexta"}
VALOR_POSTURA = {"F": 100, "N": 0, "C": -100}
VALOR_MODELO = {"POS": 100, "NEU": 0, "NEG": -100}
MIN_SEMANA = 30                      # mínimo de comentarios para mostrar una semana
ULTIMA_SEMANA = "2026-12-07"         # la del 14/12 solo tiene dos días de datos

# Cifras que salen de los notebooks y no se pueden recalcular desde data/processed
VIDEOS = 5209                        # 01_extraccion / 01b_actualizacion
COMENTARIOS = 127838                 # 02_limpieza
ACIERTO_OTROS = {"fragmento": 70, "zeroshot": 69}   # 04_validacion


def cargar_gold(nombre):
    d = pd.read_csv(PROC / nombre, sep=None, engine="python", encoding="utf-8-sig")
    d["postura"] = d["postura"].astype(str).str.strip().str.upper()
    return d[d["postura"].isin(list(VALOR_POSTURA))]


def margen(s):
    return 1.96 * s.std() / np.sqrt(len(s))


r = pd.read_csv(PROC / "comentarios_sentimiento.csv")
gold = cargar_gold("gold_postura_total.csv")
gold["val"] = gold["postura"].map(VALOR_POSTURA)

# Comparación manual / modelo sobre los 200 comentarios revisados
rev = cargar_gold("gold_postura_revisado.csv")[["comment_id", "cadena", "postura"]]
rev = rev.merge(r[["comment_id", "sentimiento"]], on="comment_id", validate="one_to_one")
rev["real"] = rev["postura"].map(VALOR_POSTURA)
rev["modelo"] = rev["sentimiento"].map(VALOR_MODELO)

# Tendencia: solo menciones directas, semanas en hora de Madrid
d = r[r["propia"]].copy()
local = pd.to_datetime(d["fecha"], utc=True).dt.tz_convert("Europe/Madrid").dt.tz_localize(None)
d["semana"] = local.dt.to_period("W").dt.start_time
d["antes"] = local < "2026-11-30"
d["valor"] = d["sentimiento"].map(VALOR_MODELO)
semanas = pd.date_range(d["semana"].min(), ULTIMA_SEMANA, freq="W-MON")

cadenas = []
for cadena, g in gold.groupby("cadena"):
    neto, m = g["val"].mean(), margen(g["val"])
    c = rev[rev["cadena"] == cadena]
    t = d[d["cadena"] == cadena]
    sem = t.groupby("semana")["valor"].agg(["mean", "count"]).reindex(semanas)
    a, b = t[t["antes"]]["valor"], t[~t["antes"]]["valor"]
    cambio = None
    if min(len(a), len(b)) >= MIN_SEMANA:
        cambio = {"puntos": round(b.mean() - a.mean(), 1),
                  "margen": round(float(np.hypot(margen(a), margen(b))), 1)}
    cadenas.append({
        "nombre": NOMBRES.get(cadena, cadena),
        "n": len(g),
        "neto": round(neto, 1),
        "bajo": round(max(neto - m, -100), 1),
        "alto": round(min(neto + m, 100), 1),
        "postura": {k: int((g["postura"] == k).sum()) for k in "CNF"},
        "manual": round(c["real"].mean(), 1),
        "modelo": round(c["modelo"].mean(), 1),
        "nModelo": len(c),
        "nAntes": len(a), "nDespues": len(b), "cambio": cambio,
        "semanas": [{"neto": round(x["mean"], 1) if x["count"] >= MIN_SEMANA else None,
                     "n": 0 if pd.isna(x["count"]) else int(x["count"])}
                    for _, x in sem.iterrows()],
    })
cadenas.sort(key=lambda c: -c["neto"])

datos = {
    "videos": VIDEOS, "comentarios": COMENTARIOS,
    "menciones": len(d), "etiquetados": len(gold), "minSemana": MIN_SEMANA,
    "semanas": [s.strftime("%Y-%m-%d") for s in semanas],
    "acierto": {"completo": round(100 * (rev["real"] == rev["modelo"]).mean()), **ACIERTO_OTROS},
    "cadenas": cadenas,
}
salida = RAIZ / "docs" / "datos.js"
salida.write_text("// Generado por scripts/generar_dashboard.py. No editar a mano.\nwindow.DATOS = "
                  + json.dumps(datos, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
print("Escrito", salida)
for c in cadenas:
    print(c["nombre"], c["neto"], c["bajo"], c["alto"], "| manual", c["manual"], "modelo", c["modelo"],
          "| cambio", c["cambio"], "| semanas", [s["neto"] for s in c["semanas"]])
print(datos["acierto"], datos["menciones"], datos["etiquetados"])
