// Plantilla de los juegos de Calliope Hacker: valores base e interruptores de prueba que comparten todos los juegos.
// Los valores propios de este juego (nombre, tamaño de la memoria, colores, paleta) están en el archivo de valores
// del juego, que va en pxt.json ANTES que este. Aquí solo hay definiciones: ninguna orden se ejecuta enseguida.
// Tiempos en milisegundos (ms), colores como número de la paleta. No cambies este archivo en un solo juego:
// es igual en todos. Para probar algo, haz una copia con otros interruptores.

namespace Nucleo {
    // ---- Interruptores de prueba. En cada juego publicado valen los valores entre paréntesis. ----
    export const INTRO = true            // false: sin intro ni tarjeta del estudio (publicado: true)
    export const DIAGNOSTICO = false     // línea abajo a la izquierda con datos de prueba (publicado: false)
    export const PRUEBA_ESTADO_INICIAL = -1 // número de un estado: saltar a él tras el arranque (publicado: -1)
    export const INTRO_INICIO_MS = 0     // la intro empieza en este punto, para probar una escena (publicado: 0)
    export const REGISTRO_BOTONES = false // escribe en la consola cada pulsación contada (publicado: false)
    export const REGISTRO_ESTADO = false // escribe en la consola cada cambio de estado (publicado: false)

    // ---- Pantalla ----
    export const ANCHO_PANTALLA = 160, ALTO_PANTALLA = 120
    export const ANCHO_LETRA = 6                     // letras font8 y font5: 6 píxeles por letra, 26 letras por línea

    // ---- Bucle principal ----
    export const MAX_TIEMPO_IMAGEN_MS = 50           // el tiempo de cada imagen se limita a 0..50 ms
    export const CICLO_MS = 10                       // ciclo fijo de cálculo recomendado para un juego
    export const MAX_CICLOS_POR_IMAGEN = 5           // con CICLO_MS: como mucho 50 ms de juego por imagen

    // ---- Intro, tarjeta del estudio, título ----
    export const OMITIR_DESDE_MS = 500               // A o B salta la intro a partir de 500 ms
    export const INTRO_MAX_SALTO_MS = 250            // salto de tiempo más grande que acepta la intro en cada imagen
    export const ESTUDIO_MS = 6000                   // tarjeta del estudio «Calliope Hacker presenta»
    export const ESTUDIO_OMITIR_MS = 1500            // la tarjeta se puede dejar con A o B 1,5 s después de empezar
    export const TITULO_ENTRADA_MS = 1500            // el rótulo del título cae; después aparecen el menú y los botones
    export const TECLEO_MS_POR_LETRA = 40            // los subtítulos aparecen letra a letra
    export const SUBTITULO_DESLIZAR_MS = 120         // la franja de los subtítulos sube

    // ---- Menús, fin de partida, iniciales ----
    export const FIN_BLOQUEO_MS = 600                // A y B no cuentan este tiempo tras el fin y en las iniciales
    export const INICIALES_REPETIR_TRAS_MS = 400, INICIALES_REPETIR_MS = 150
    export const PUESTOS_RECORDS = 5

    // ---- Carteles y textos flotantes ----
    export const CARTEL_COLA = 3, CARTEL_MS = 1500, CARTEL_ABRIR_MS = 120
    export const FLOTANTE_MS = 400, FLOTANTE_SUBIDA = 10

    // ---- Tutorial ----
    export const TUT_PASO_MAX_MS = 40000             // tras 40 s un paso cuenta como superado (nadie se atasca)
    export const TUT_SALIR_MANTENER_MS = 1500        // mantén ABAJO este tiempo para salir del tutorial
    export const TUT_MENSAJE_MS = 800                // cartel de TUT_GOOD, TUT_RETRY o TUT_EARLY
    export const TUT_PASO_PAUSA_MS = 1500            // pausa después de superar un paso
    export const TUT_PISTA_PARPADEO_MS = 900
    export const TUT_BOTON_PARPADEO_MS = 333         // el símbolo del botón parpadea 3 veces por segundo

    // ---- Sonido ----
    export const VOLUMEN_ESCALONES = [0, 64, 128, 192, 255]
    export const VOLUMEN_ESCALON_INICIAL = 3         // 192
    export const PARTITURA_TARDE_MS = 100            // las notas de la partitura más tardías que esto se saltan

    // ---- Cuidado con los destellos ----
    export const DESTELLO_DISTANCIA_MS = 1000        // un destello de pantalla completa como mucho una vez por segundo
}
