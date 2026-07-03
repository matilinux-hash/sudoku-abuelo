# Sudoku para el abuelo

Web local y sencilla para generar sudokus y resolverlos en pantalla sin instalar nada.

## Archivos

- `index.html`: pagina principal.
- `styles.css`: estilos de la interfaz.
- `script.js`: generador de sudokus, tablero y validaciones.
- `specs.txt`: notas previas del proyecto.

## Uso

1. Abre `index.html` en el navegador.
2. Elige la dificultad.
3. Pulsa `Nuevo sudoku` para generar una partida.
4. Escribe numeros con el teclado o usando los botones laterales.
5. Usa `Comprobar` para marcar errores y `Reiniciar` para volver al estado inicial del tablero.

## Notas

- Funciona offline, sin servidor ni dependencias externas.
- La partida actual se guarda en `localStorage` y se recupera al recargar la pagina.
