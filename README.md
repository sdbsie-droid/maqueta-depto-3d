# Maqueta 3D del departamento · SD Propiedades

Recorrido 3D interactivo de un departamento de 1 dormitorio, armado con three.js a partir del plano y de fotos del inmueble.

**Resultado:** `maqueta-depto.html` (y su copia `index.html` para GitHub Pages) — un solo archivo, funciona sin internet.

## Cómo se usa
- **Vista general:** el plano en 3D sin techo. Arrastrar para girar, rueda o pellizco para zoom.
- **Caminar por adentro:** recorrido a la altura de los ojos.
  - Compu: flechas (o W/S) para avanzar, A/D de costado, Shift para correr, arrastrar el mouse para mirar, Esc para salir.
  - Celular: joystick izquierdo para moverse y derecho para mirar.
- Menú "Ambientes" (arriba a la derecha): Vista general, Entrada, Living, Cocina, Dormitorio, Baño y Balcón.

## Cómo se reconstruye
```
npm install
python build.py
```
`build.py` empaqueta `main.js` con esbuild, lo inserta en `template.html` y escribe `maqueta-depto.html`.

## Archivos
- `main.js`: escena (paredes, muebles, luz, cámara y controles). Las coordenadas están en píxeles del plano (150 px = 1 m).
- `template.html`: interfaz (botones, joysticks, textos).
- `skyline.jpg`: foto del balcón usada como panorama exterior.

## Aproximaciones
- Medidas trazadas del plano; el baño y el dormitorio difieren unos centímetros de los rótulos.
- Muebles, aberturas y artefactos aproximados a partir de las fotos.
- La ciudad exterior es genérica, salvo el panorama de la foto del balcón.
