# Estudio vocal

App web instalable (PWA) para la práctica diaria de canto, del nivel 1 al 4 del programa de técnica vocal. Funciona sin internet y **analiza la voz dentro del teléfono: no envía audio ni datos a ningún servidor**.

**Abrir:** https://johansebc.github.io/estudio-vocal/

## Qué tiene

- **Rutina por niveles** con cronómetro por pasos, sesión de día de turno (10 min) y semáforo de salud vocal (molestia 0–1 sesión completa, 2–3 solo semiocluidos y Stemple suave, 4 o más descanso; noche sin dormir: solo 10 min).
- **Afinador en tiempo real:** línea de tono sobre el teclado y aguja en cents (verde dentro de ±25 c). Toca una tecla para fijar la nota objetivo.
- **Cronómetro automático de Stemple:** detecta el inicio y el fin de la nota («i» en Fa3, «ol» en Do3–Sol3 para hombres; Fa4 y Do4–Sol4 para mujeres) y el siseo «sss» para la meta.
- **Sirenas:** marca saltos bruscos de tono y cortes de voz (posibles quiebres).
- **Medidor de rango:** cuenta solo notas sostenidas medio segundo.
- **Escalas con modo eco calificado:** escuchas el patrón, lo repites y cada nota sale con su desvío en cents.
- **Messa di voce:** volumen y afinación en la misma gráfica, centro de la nota (meta ±15 c) y cambio de afinación al crecer.
- **Analizar una grabación** (archivo de audio) sin subirlo a ningún lado.
- **Historial solo en el teléfono**, botón para copiar la fila del día a la hoja «Registro diario» de la bitácora, y copia de seguridad en .json o .csv.

## Instalar en Android

1. Abre el enlace en **Chrome**.
2. Toca **Instalar** en la barra roja (o menú ⋮ › *Agregar a la pantalla principal* / *Instalar app*).
3. La primera vez que uses el micrófono, Chrome pide permiso: acepta.

Después de abrirla una vez con internet, funciona sin conexión.

## Notas técnicas

- Detección de tono: algoritmo YIN (de Cheveigné y Kawahara, *J. Acoust. Soc. Am.* 2002) sobre audio submuestreado a ~22–24 kHz en un AudioWorklet; un cuadro cada 20 ms.
- Se piden al micrófono sin cancelación de eco, sin supresión de ruido y sin control automático de ganancia, para no deformar el tono ni el volumen. El volumen es relativo (dB respecto al máximo), no está calibrado.
- Archivos: `index.html`, `app.css`, `js/main.js` (interfaz), `js/pitch.js` (análisis), `js/mic-worklet.js` (captura), `sw.js` (uso sin internet), `manifest.webmanifest`.
- Piano: muestras del **Salamander Grand Piano V3** (Yamaha C5) de Alexander Holm, licencia [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/), tomadas de [Tone.js audio](https://github.com/Tonejs/audio); recortadas a 5 s y comprimidas en mono (carpeta `piano/`). Una muestra cada tercera menor, de Do2 a Do6, afinada al semitono exacto. El modelo de sirena usa un tono suave porque un piano no puede deslizarse.
- Fuentes Inter y Fraunces incluidas localmente (licencia SIL Open Font License, en `fonts/`).

Si sientes dolor o ardor, para. Ronquera de más de 2 semanas, dolor o dificultad para tragar: consulta.
