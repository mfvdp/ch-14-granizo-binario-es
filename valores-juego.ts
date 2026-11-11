// Valores del juego para la plantilla de Calliope Hacker (primer archivo de pxt.json, antes de los archivos núcleo).
// Los leen los archivos núcleo; por eso estos nombres no se pueden cambiar.

namespace ValoresJuego {
    export const ID = "granizo-binario"       // = "name" en pxt.json; la partida guardada y los ajustes dependen de él
    export const TITULO = "GRANIZO|BINARIO"  // rótulo del título, "|" = salto de línea
    export const VERSION_MEMORIA = 1   // súbelo solo si cambia el orden de los campos del juego en la memoria
    export const TAMANO_MEMORIA = 88   // 56 bytes del núcleo + 32 de los campos del juego
    export const RECORDS_MIN_PUNTOS = 500 // con menos de 500 puntos no se entra en los 5 mejores

    // Papeles de los colores de la pantalla = números de la paleta; son los mismos en la paleta de cada sector
    export const COLOR_FONDO = 15      // TINTA: panel, consola, recuadros, franjas
    export const COLOR_TEXTO = 1       // BLANCO
    export const COLOR_ACENTO = 2      // ACENTO (color del sector)
    export const COLOR_TEXTO_ACENTO = 15 // texto oscuro sobre el acento claro del sector
    export const COLOR_APAGADO = 8     // APAGADO
    export const COLOR_MARCO = 9       // MARCO
    export const COLOR_EMBLEMA = 4     // la plantilla ya no lo lee; sigue aquí porque la plantilla lo pide

    // Paleta S1 ACCESO (verde de terminal), 48 bytes (16 x RGB) = "palette" en pxt.json, en el mismo orden
    export const PALETA = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 06160e 0d3321 9dffc8 b8ff5c 2a1440 06080f`
}
