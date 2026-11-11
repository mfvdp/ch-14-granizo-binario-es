# Parte técnica: Granizo binario

Aquí tienes en pocas palabras cómo está organizado el código y cómo se construye. El saludo y las primeras ideas para
cambiar el juego están en `README.md`.

## Organización

Es un proyecto para MakeCode Arcade escrito en TypeScript. `pxt.json` da el nombre del proyecto `granizo-binario` y la
lista de todos los archivos, en el orden en que MakeCode los lee. `mkc.json` dice para qué aparato se construye: el
Calliope mini 3 con GameKit (variante «n3»).

Los archivos del juego:

- `valores-juego.ts`: Valores del juego para la plantilla de Calliope Hacker (primer archivo de pxt.json, antes de los
  archivos núcleo).
- `textos.ts`: Catálogo de textos del juego TextosJuego.catalogo: 67 claves, un texto por clave, cada fila con «// max
  N».
- `valores.ts`: Todos los valores fijos del juego (medidas, tiempos, puntos, fórmulas de las oleadas) y las
  enumeraciones Paquete, ModoJuego y Fase.
- `graficos.ts`: Papeles de la paleta, siete paletas, la función aspecto y todo lo que se dibuja con órdenes.
- `efectos.ts`: Efectos de sonido, partitura de la intro y motivo del título.
- `progreso.ts`: Campos del juego en la memoria, encima de la memoria de la plantilla (nucleo-memoria.ts, Memoria).
- `oleadas.ts`: Datos de las oleadas y de los firewalls.
- `reglas.ts`: Las reglas del juego, sin imagen ni sonido: paquetes (cupo fijo), patrón, rayo, combo, puntos, núcleo,
  firewall, potenciadores, secuencia de la oleada y sucesos.
- `juego.ts`: Una partida encima de las Reglas, con imagen y sonido.
- `panel.ts`: Franja de arriba (panel), tarjetas del sector y final, líneas del fin de partida, texto extra de los
  récords y línea del título.
- `cine.ts`: Escenas de la intro y fondo del título.
- `paginas.ts`: Páginas propias sobre el fondo del título: la elección de sector (primera página) y el modo sin fin
  cerrado (segunda página).
- `tutorial.ts`: Guion del tutorial para el marco de la plantilla: TutorialJuego.guion (un Tutorial.Guion).
- `main.ts`: Aquí empieza todo: este archivo entrega a la plantilla las funciones del juego.

Los archivos cuyo nombre empieza por `nucleo-` son la plantilla común. Varios juegos de Calliope Hacker comparten
estos archivos: arranque, menús, botones, textos, partida guardada, sonido y tutorial. Ojo: `Nucleo` es solo el nombre
de los valores base de la plantilla (por ejemplo `Nucleo.CICLO_MS`); los demás bloques de la plantilla tienen nombres
como `Flujo`, `Pantalla` o `Sonido`. El núcleo que defiendes en el juego aparece en nombres como `NUCLEO_MAX` o
`dibujarNucleo`.

- `nucleo-valores.ts`: Valores base e interruptores de prueba que comparten todos los juegos.
- `nucleo-azar.ts`: Generador de números al azar con semilla (método xorshift32).
- `nucleo-botones.ts`: Leer los botones.
- `nucleo-textos.ts`: Catálogo de textos.
- `nucleo-memoria.ts`: Memoria del juego con versión y suma de control, los 5 mejores con iniciales, volumen.
- `nucleo-sonido.ts`: Efectos de sonido, partitura de la intro, sintonías y volumen.
- `nucleo-pantalla.ts`: Ayudas para textos, recuadros, letra grande, carteles, textos flotantes y la línea de
  diagnóstico.
- `nucleo-tutorial.ts`: Marco del tutorial, separado del juego.
- `nucleo-flujo.ts`: Arranque, menús y bucle principal como una sola máquina de estados.

Las reglas del juego están en `reglas.ts`, sin imagen ni sonido: paquetes, patrón, rayo, combo, puntos y firewall.
Avanzan en pasos fijos de 10 ms y avisan de lo que ha pasado con sucesos; `juego.ts` lleva una partida entera y
convierte los sucesos en sonidos e imágenes. Las oleadas y los firewalls son tablas en `oleadas.ts`. Todo lo que se ve
lo dibujan `graficos.ts`, `juego.ts`, `panel.ts` y `cine.ts`.

## Construir el juego

- **En el navegador:** abre arcade.makecode.com, elige «Importar» y abre el archivo del juego `granizo-binario.hex`.
  Todo el código está dentro del archivo del juego. El simulador muestra el juego enseguida.
- **En el ordenador:** con la herramienta de línea de comandos de MakeCode (paquete npm `makecode`), ejecuta `makecode
  build` en esta carpeta. El archivo del juego para el aparato queda después en `built/n3/binary.hex`.

## En el aparato

Conecta el Calliope mini 3 al ordenador con el cable USB. Aparece como una unidad de disco. Arrastra el archivo del
juego (`.hex`) a esa unidad; después el juego arranca solo. La pantalla del GameKit tiene 160 × 120 píxeles y 16
colores. Si cargas otro programa, MakeCode borra la partida guardada la próxima vez que arranca.

Este juego también existe en alemán, inglés y francés. Las cuatro versiones salen del mismo proyecto de origen.
