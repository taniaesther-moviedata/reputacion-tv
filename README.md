# Reputación de las cadenas de televisión en YouTube durante la campaña del 29N

Análisis reputacional de cinco cadenas de televisión españolas a partir de los comentarios de sus canales de informativos en YouTube, durante la campaña de las elecciones generales del 29 de noviembre de 2026 (del 15 de octubre al 15 de diciembre).

**[Ver el dashboard interactivo](https://taniaesther-moviedata.github.io/reputacion-tv/)**

**Pregunta:** ¿Cómo valora la audiencia de YouTube a cada cadena y cómo cambió esa valoración alrededor del 29N?

**Cadenas analizadas:** RTVE, Antena 3, laSexta, Mediaset (contenido de actualidad de Telecinco y Cuatro) y La Séptima.

---

## Resultados principales

Sentimiento neto hacia la cadena (% a favor − % en contra), según **280 comentarios etiquetados a mano**:

| Nivel | Cadena | Sentimiento neto | Intervalo 95 % | n |
|---|---|---|---|---|
| Valoración positiva | La Séptima | **+44** | +25 a +63 | 80 |
| Opinión dividida | Mediaset | **−16** | −36 a +4 | 80 |
| Rechazo fuerte | Antena 3 | **−75** | −95 a −55 | 40 |
| | RTVE | **−88** | −101 a −75 | 40 |
| | laSexta | **−98** | −103 a −93 | 40 |

![Sentimiento neto por cadena](img/sentimiento_neto_cadenas.png)

- **La Séptima es la única cadena valorada positivamente.**
- **Mediaset ocupa una posición intermedia**, con las opiniones muy repartidas.
- **Antena 3, RTVE y laSexta forman un bloque de rechazo.** Dentro de él las diferencias no son concluyentes, salvo que laSexta está prácticamente en el mínimo.

> Estos resultados reflejan la opinión de **quienes comentan en YouTube**, una audiencia autoseleccionada, no la de la población general.

---

## Datos

| Concepto | Valor |
|---|---|
| Fuente | YouTube Data API v3 |
| Periodo | 15/10/2026 – 15/12/2026 |
| Vídeos de actualidad | 5.209 |
| Comentarios tras la limpieza | 127.838 |
| Comentarios que hablan de la cadena | 7.519 |
| Comentarios con mención directa a la cadena o sus presentadores | 3.334 |
| Comentarios etiquetados a mano | 280 |

Canales: RTVE Noticias, Antena 3 Noticias, laSexta Noticias, Mediaset Infinity y La Séptima.

---

## Metodología

### 1. Extracción
- Vídeos del periodo obtenidos de la lista de subidas de cada canal. Se eligió este método porque consume 1 unidad de cuota por consulta, frente a las 100 de la búsqueda.
- **Mediaset** no tiene un canal propio de informativos, así que se usó Mediaset Infinity y se filtró el contenido de actualidad en tres pasos:
  1. hashtags de programas informativos (`#informativostelecinco`, `#vamosaver`, `#enbocadetodos`…);
  2. rescate por palabras clave en el título (accidente, elecciones, nombres de candidatos…);
  3. revisión manual de los vídeos rescatados para eliminar falsos positivos.
- Comentarios principales (sin respuestas), con un máximo de 500 por vídeo ordenados por relevancia, para que un vídeo viral no domine la muestra.
- **No se guardan nombres de autores**, y en la limpieza se eliminan las menciones `@usuario`.

### 2. Limpieza
Duplicados, enlaces, menciones y comentarios vacíos. Los emojis se mantienen porque aportan sentimiento.

### 3. ¿El comentario habla de la cadena?
La mayoría de los comentarios opinan sobre la noticia, no sobre el medio. Se clasificaron con dos criterios:
- **Mención directa:** nombre de la cadena o de sus presentadores.
- **Mención genérica:** términos sobre cómo se informa ("manipulación", "propaganda", "tendencioso"…), atribuidos a la cadena del vídeo.

**Validación:** en una muestra aleatoria de 50, el **76 %** se refería realmente al medio. Los errores procedían sobre todo de "periodista" en noticias internacionales.

### 4. Sentimiento y postura
Primero se aplicó el modelo de sentimiento [pysentimiento](https://github.com/pysentimiento/pysentimiento), entrenado en español. El análisis de sus resultados reveló dos problemas:

**a) Sesgo del propio filtro.** Los comentarios que entran solo por términos genéricos salen más negativos (entre 13 y 34 puntos), porque esos términos son críticos por definición. Por eso el indicador principal usa **solo menciones directas**.

**b) El modelo mide el tono, no la postura.** Un comentario como *"¡Felicidades, Javier! Feijóo es un mentiroso… sois periodistas de verdad"* apoya a la cadena, pero el modelo lo clasifica como negativo por el insulto a un tercero.

Para medirlo, se creó un **patrón oro**: 280 comentarios etiquetados a mano según su postura hacia la cadena (a favor, en contra, neutral), con el título del vídeo como contexto para interpretar la ironía. Después se compararon tres métodos automáticos:

| Método | Acierto |
|---|---|
| pysentimiento sobre el comentario completo | **74 %** |
| pysentimiento solo sobre la frase que menciona a la cadena | 70 % |
| Clasificación de postura *zero-shot* (mDeBERTa multilingüe) | 69 % |

![Sesgo del modelo por cadena](img/sesgo_modelo_cadenas.png)

Ninguno superó el 74 %. El error, además, **no era igual en todas las cadenas**: el modelo infravaloraba a La Séptima en 46 puntos (su audiencia la defiende atacando a terceros) y sobrevaloraba a Antena 3 en 40.

**Decisión:**
- **Los niveles de cada cadena se calculan con las etiquetas manuales**, con intervalos de confianza. Se etiquetaron 40 comentarios más de La Séptima y Mediaset para reducir su margen de error, que era de unos ±29 puntos.
- **El modelo se usa solo para tendencias semanales**, con el supuesto de que su sesgo en cada cadena se mantiene estable en el tiempo.

---

## Limitaciones

- **Audiencia autoseleccionada:** quien comenta en YouTube no representa a toda la audiencia de la cadena.
- **Muestras manuales pequeñas** (40–80 por cadena): sirven para distinguir niveles, no diferencias finas dentro de un mismo bloque.
- **Mediaset** agrupa contenido de actualidad de Telecinco y Cuatro, no un canal de informativos propiamente dicho.
- **laSexta Noticias** publica pocos vídeos y tiene pocos comentarios, por lo que es la cadena con menos datos.
- **Las tendencias semanales** dependen del supuesto de sesgo estable del modelo.
- **Las etiquetas manuales** las asignó una sola persona.

---

## Estructura del repositorio

```
reputacion-tv/
├── data/
│   ├── raw/          # vídeos y comentarios en bruto (no se suben al repositorio)
│   └── processed/    # sentimiento, comentarios filtrados y etiquetas manuales
├── notebooks/
│   ├── 01_extraccion_youtube.ipynb   # vídeos, estadísticas, filtro de Mediaset y comentarios
│   ├── 01b_actualizacion.ipynb       # actualización de datos hasta el 15/12
│   ├── 02_limpieza.ipynb             # limpieza, filtro "habla de la cadena" y sentimiento
│   ├── 03_evolucion.ipynb            # evolución semanal alrededor del 29N
│   └── 04_validacion.ipynb           # patrón oro, comparación de métodos e intervalos
├── scripts/
│   └── generar_dashboard.py          # calcula los datos agregados del dashboard
├── docs/                             # dashboard web (GitHub Pages)
└── README.md
```

---

## Cómo reproducirlo

1. Crea una clave de la **YouTube Data API v3** en Google Cloud.
2. Crea un archivo `.env` en la raíz del proyecto con:
   ```
   YT_KEY=tu_clave
   ```
3. Instala las dependencias:
   ```
   pip install pandas google-api-python-client python-dotenv pysentimiento transformers scikit-learn matplotlib
   ```
4. Ejecuta los notebooks en orden. La descarga completa de comentarios cabe en la cuota gratuita diaria (10.000 unidades).
5. Actualiza los datos del dashboard:
   ```
   python scripts/generar_dashboard.py
   ```

---

## Herramientas

Python · pandas · YouTube Data API · pysentimiento · Hugging Face Transformers · scikit-learn · matplotlib

---

## Próximos pasos

- **Índice de crítica informativa:** porcentaje de comentarios de cada canal que acusan al medio de manipular o sesgar la información.
- Tono general de la conversación (sentimiento de los 127.838 comentarios).

---

**Autora:** Tania Adrianzen Acero · [LinkedIn](https://www.linkedin.com/in/tania-adrianzen-acero/)
