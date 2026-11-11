# Granizo binario

¡Hola! Esto es **Granizo binario**, un juego de **Calliope Hacker** para el **Calliope mini 3 con GameKit**.

Abajo hay cuatro bits. Juntos forman un número en binario: valen 8, 4, 2 y 1. Desde arriba caen paquetes de datos
con números. Pon en los bits el número del paquete más cercano y lánzale un rayo antes de que llegue al núcleo.
Hay cinco sectores, cada uno con un firewall al final. Desde el sector 4 también puedes jugar sin fin.

## Cómo se juega

- **Cruceta (izquierda, arriba, abajo, derecha):** encender o apagar el bit 8, 4, 2 o 1
- **A:** lanzar el rayo al paquete más cercano que pide tu número
- **B:** apagar todos los bits (con 8 bits: cambiar a la otra mitad)
- **Menú:** pausa

## Cámbialo tú

Todo el código está dentro de este archivo del juego. Ábrelo en MakeCode Arcade (arcade.makecode.com, «Importar»).
Un buen comienzo es el archivo `valores.ts`: ahí están todos los números del juego. Tres ideas para probar:

- `BONO_BIT = 15`: los puntos de más cuando solo has cambiado un bit desde tu último acierto. Pon 50: en el paso 4
  del tutorial («Solo un bit») sale «+60 BIT» en vez de «+25 BIT».
- `CIERRE_MS = 500`: cuántos milisegundos se queda cerrado el puerto cuando tu rayo no encuentra ningún paquete. Pon
  2000: pensarás muy rápido antes de pulsar A.
- `SIN_PERDER_ANILLO = false` es un interruptor para pruebas. Ponlo en `true`: los paquetes que llegan al núcleo ya
  no le quitan anillos, y puedes ver todos los sectores con calma.

Cambia un número, pon en marcha el simulador y mira qué pasa. Si algo deja de funcionar, vuelve a poner el número
de antes.

La explicación del código para niños, familias y profesores está en calliope-hacker.de.
