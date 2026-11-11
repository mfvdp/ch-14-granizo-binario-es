// Plantilla: ayudas para textos, recuadros, letra grande, carteles, textos flotantes y la línea de diagnóstico.
// Reglas: indica siempre el tipo de letra (sin él, print elige font12 para algunas letras y rompe el diseño);
// los textos del catálogo en font5 solo con imprimirAuto (font5 no tiene tildes, ñ ni ¿ ¡);
// los colores de la pantalla solo con los papeles de ValoresJuego (COLOR_FONDO recuadro, COLOR_MARCO marco,
// COLOR_TEXTO texto, COLOR_ACENTO destacado, COLOR_APAGADO texto secundario); los textos no se vuelven a montar en
// cada imagen (guárdalos).

namespace Pantalla {
    // La imagen de la pantalla del aparato (`screen`), en la que se dibuja todo. Los archivos núcleo dibujan a
    // través de esta función.
    export function superficie(): Image { return screen }

    // ---- opciones de los carteles ----
    export const CARTEL_PRIORIDAD = 1 // pasa delante de los normales; con la cola llena echa al último normal
    export const CARTEL_INTERRUMPIR = 2 // sustituye enseguida al cartel visible (ese vuelve a salir después)
    export const CARTEL_REPETIR = 4  // puede ir dos veces seguidas en la cola

    // ---- texto ----
    export function esAscii(s: string): boolean {
        for (let i = 0; i < s.length; i++) {
            const c = s.charCodeAt(i)
            if (c < 32 || c > 126) return false
        }
        return true
    }

    // font5 solo si todas las letras son ASCII 32..126; si no, font8 (igual de ancha, 3 píxeles más alta).
    export function imprimirAuto(s: string, x: number, y: number, color: number): void {
        screen.print(s, x, y, color, esAscii(s) ? image.font5 : image.font8)
    }

    export function centroX(s: string): number { return (Nucleo.ANCHO_PANTALLA - s.length * Nucleo.ANCHO_LETRA) >> 1 }

    // Texto centrado en font8; pequena = con imprimirAuto (font5 si es solo ASCII).
    export function imprimirCentrado(s: string, y: number, color: number, pequena?: boolean): void {
        const x = centroX(s)
        if (pequena) imprimirAuto(s, x, y, color)
        else screen.print(s, x, y, color, image.font8)
    }

    // Texto con una sombra de 1 píxel en COLOR_FONDO (se lee bien sobre un fondo que se mueve).
    export function imprimirConSombra(s: string, x: number, y: number, color: number): void {
        screen.print(s, x + 1, y + 1, ValoresJuego.COLOR_FONDO, image.font8)
        screen.print(s, x, y, color, image.font8)
    }

    export function imprimirAutoConSombra(s: string, x: number, y: number, color: number): void {
        imprimirAuto(s, x + 1, y + 1, ValoresJuego.COLOR_FONDO)
        imprimirAuto(s, x, y, color)
    }

    // Recuadro en COLOR_FONDO con marco de 1 píxel en COLOR_MARCO; (x1, y1) queda justo fuera, abajo a la derecha.
    export function dibujarRecuadro(x0: number, y0: number, x1: number, y1: number): void {
        screen.fillRect(x0, y0, x1 - x0, y1 - y0, ValoresJuego.COLOR_FONDO)
        screen.drawRect(x0, y0, x1 - x0, y1 - y0, ValoresJuego.COLOR_MARCO)
    }

    // Etiqueta a la izquierda, valor alineado a la derecha (líneas del fin de partida).
    export function imprimirLinea(etiqueta: string, valor: string, y: number, x0: number, x1: number): void {
        screen.print(etiqueta, x0, y, ValoresJuego.COLOR_TEXTO, image.font8)
        screen.print(valor, x1 - valor.length * Nucleo.ANCHO_LETRA, y, ValoresJuego.COLOR_TEXTO, image.font8)
    }

    // ---- letra grande: letras de 5 x 7 puntos, A-Z y 0-9, en cualquier escala >= 1 ----
    // Además las mayúsculas con tilde o diéresis À Á È É Ê Í Ó Ú Ç Ñ Ä Ö Ü para los nombres de los juegos en cada
    // idioma (la letra se encoge a 5 filas bajo la tilde, como en una pantalla LCD de letras). Cada letra avanza 6 *
    // escala; las demás letras se dibujan con font8 ampliada.
    // Filas de cada letra: 7 bytes por letra, el bit 4 es la columna izquierda; primero en el orden de
    // LETRAS_GRANDES y luego en el de LETRAS_TILDE.
    const LETRAS_GRANDES = "ACEHIKLNOPRSUBDFGJMQTVWXYZ0123456789"
    // códigos de las mayúsculas con tilde (Latin-1, un byte cada una; números y no un texto, para que sus letras
    // pequeñas de font8 no entren en el programa)
    const LETRAS_TILDE = hex`c0c1c8c9cacdd3dac7d1c4d6dc`
    const DIBUJOS_GRANDES = hex`0e11111f1111110f10101010100f1f10101e10101f1111111f1111111f04040404041f111214181412111010101010101f111915131111110e11111111110e1e11111e1010101e11111e1412110f10100e01011e1111111111110e1e11111e11111e1e11111111111e1f10101e1010100f10101711110f0101010101110e111b15151111110e11111115120d1f04040404040411111111110a041111111515150a11110a040a111111110a040404041f01020408101f0e11131519110e040c040404040e0e11010204081f1f02040201110e02060a121f02021f101e0101110e0608101e11110e1f0102040808080e11110e11110e0e11110f01020c08040e111f111102040e111f111108041f101e101f02041f101e101f040a1f101e101f02041f0404041f02040e1111110e0204111111110e0f1010100f040c0d1211191513110a000e111f11110a000e1111110e0a00111111110e`
    let letraGrande2: image.Font = null
    let letraGrande3: image.Font = null

    export function imprimirGrande(s: string, x: number, y: number, escala: number,
        color: number, sombra: number): void {
        if (!s) return
        if (sombra >= 0) {
            const d = Math.max(1, escala >> 1)
            imprimirLineaGrande(s, x + d, y + d, escala, sombra)
        }
        imprimirLineaGrande(s, x, y, escala, color)
    }

    // Ancho exacto sin el hueco del final: (6 * n - 1) * escala.
    export function anchoGrande(s: string, escala: number): number {
        if (!s || s.length == 0) return 0
        return (s.length * 6 - 1) * escala
    }

    function imprimirLineaGrande(s: string, x: number, y: number, escala: number, color: number): void {
        for (let i = 0; i < s.length; i++) {
            const codigo = s.charCodeAt(i)             // sin crear un texto de 1 letra por letra e imagen
            const cx = x + i * 6 * escala
            if (codigo == 32) continue
            let g = -1
            for (let j = 0; j < LETRAS_GRANDES.length && g < 0; j++)
                if (LETRAS_GRANDES.charCodeAt(j) == codigo) g = j
            for (let j = 0; j < LETRAS_TILDE.length && g < 0; j++)
                if (LETRAS_TILDE[j] == codigo) g = LETRAS_GRANDES.length + j
            if (g < 0) {
                screen.print(s.charAt(i), cx, y, color, letraGrande(escala))
                continue
            }
            for (let fila = 0; fila < 7; fila++) {
                const bits = DIBUJOS_GRANDES[g * 7 + fila]
                let columna0 = -1
                for (let c = 0; c <= 5; c++) {
                    const encendido = c < 5 && (bits & (0x10 >> c)) != 0
                    if (encendido && columna0 < 0) columna0 = c
                    else if (!encendido && columna0 >= 0) {
                        screen.fillRect(cx + columna0 * escala, y + fila * escala,
                            (c - columna0) * escala, escala, color)
                        columna0 = -1
                    }
                }
            }
        }
    }

    function letraGrande(escala: number): image.Font {
        if (escala >= 3) {
            if (!letraGrande3) letraGrande3 = image.scaledFont(image.font8, 3)
            return letraGrande3
        }
        if (!letraGrande2) letraGrande2 = image.scaledFont(image.font8, 2)
        return letraGrande2
    }

    // ---- cola de carteles: uno visible, como mucho Nucleo.CARTEL_COLA en total ----
    const clavesCartel: string[] = []
    const coloresCartel: number[] = []
    const opcionesCartel: number[] = []
    let cartelMs = 0
    // ---- texto flotante ----
    let textoFlotante = ""
    let flotanteX = 0, flotanteY = 0, flotanteMs = 0

    function esPrioritario(k: number): boolean {
        return (opcionesCartel[k] & (CARTEL_PRIORIDAD | CARTEL_INTERRUMPIR)) != 0
    }

    // Pone un cartel en la cola (clave del catálogo). La misma clave nunca va dos veces seguidas, salvo con
    // CARTEL_REPETIR. Los carteles con CARTEL_PRIORIDAD van justo detrás del cartel visible y de los otros
    // prioritarios; si la cola está llena, echan al último cartel normal. Los carteles con CARTEL_INTERRUMPIR
    // sustituyen enseguida al visible. Devuelve false si el cartel se descartó (toca el sonido que va con él solo si el
    // cartel se muestra).
    export function mostrarCartel(clave: string, opciones?: number, color?: number): boolean {
        const f = opciones === undefined ? 0 : opciones
        const c = color === undefined ? ValoresJuego.COLOR_TEXTO : color
        const n = clavesCartel.length
        if (n > 0 && clavesCartel[n - 1] == clave && !(f & CARTEL_REPETIR)) return false
        if (n > 0 && (f & CARTEL_INTERRUMPIR)) {
            if (n >= Nucleo.CARTEL_COLA) {
                let d = n - 1                              // echa al último cartel normal; si no hay, al último
                while (d > 0 && esPrioritario(d)) d--
                if (d == 0) d = n - 1
                clavesCartel.removeAt(d); coloresCartel.removeAt(d); opcionesCartel.removeAt(d)
            }
            clavesCartel.insertAt(0, clave); coloresCartel.insertAt(0, c); opcionesCartel.insertAt(0, f)
            cartelMs = 0
            return true
        }
        if (!(f & (CARTEL_PRIORIDAD | CARTEL_INTERRUMPIR)) || n == 0) {
            if (n >= Nucleo.CARTEL_COLA) return false
            clavesCartel.push(clave); coloresCartel.push(c); opcionesCartel.push(f)
            if (n == 0) cartelMs = 0
            return true
        }
        let pos = 1
        while (pos < n && esPrioritario(pos)) pos++
        if (n >= Nucleo.CARTEL_COLA) {
            if (pos >= n) return false                 // la cola solo tiene carteles prioritarios
            clavesCartel.pop(); coloresCartel.pop(); opcionesCartel.pop() // la última entrada es un cartel normal
        }
        clavesCartel.insertAt(pos, clave); coloresCartel.insertAt(pos, c)
        opcionesCartel.insertAt(pos, f)
        return true
    }

    // Texto corto que sube (por ejemplo PERFECTO): sube Nucleo.FLOTANTE_SUBIDA píxeles en Nucleo.FLOTANTE_MS.
    // Recibe el texto, no una clave.
    export function mostrarFlotante(texto: string, x: number, y: number): void {
        textoFlotante = texto; flotanteX = x; flotanteY = y; flotanteMs = 0
    }

    // El Flujo la llama en cada imagen, menos durante la pausa.
    export function actualizar(dt: number): void {
        if (clavesCartel.length > 0) {
            cartelMs += dt
            if (cartelMs >= Nucleo.CARTEL_MS) {
                clavesCartel.shift(); coloresCartel.shift(); opcionesCartel.shift(); cartelMs = 0
            }
        }
        if (textoFlotante.length > 0) {
            flotanteMs += dt
            if (flotanteMs >= Nucleo.FLOTANTE_MS) textoFlotante = ""
        }
    }

    // Quita todos los carteles y textos flotantes (partida nueva, salir de una partida, título).
    export function vaciar(): void {
        while (clavesCartel.length > 0) { clavesCartel.pop(); coloresCartel.pop(); opcionesCartel.pop() }
        cartelMs = 0
        textoFlotante = ""
    }

    export function cantidadCarteles(): number { return clavesCartel.length }

    // Texto flotante y cartel actual; un juego la llama al final de su función de dibujar el juego o el tutorial.
    export function dibujarEncima(): void {
        if (textoFlotante.length > 0) {
            const subida = Math.idiv(Nucleo.FLOTANTE_SUBIDA * flotanteMs, Nucleo.FLOTANTE_MS)
            imprimirAutoConSombra(textoFlotante, flotanteX, flotanteY - subida, ValoresJuego.COLOR_TEXTO) // sombra
        }
        if (clavesCartel.length > 0) dibujarCartel(Textos.texto(clavesCartel[0]), coloresCartel[0], cartelMs)
    }

    // Recuadro del cartel (COLOR_FONDO, marco COLOR_MARCO, centrado, y 44..60, font8). edadMs abre el recuadro desde la
    // línea del centro en Nucleo.CARTEL_ABRIR_MS; el texto aparece cuando ya está abierto.
    export function dibujarCartel(t: string, color: number, edadMs: number): void {
        const w = t.length * Nucleo.ANCHO_LETRA + 14
        const x0 = (Nucleo.ANCHO_PANTALLA - w) >> 1
        if (edadMs < Nucleo.CARTEL_ABRIR_MS) {
            const h = 2 + Math.idiv(14 * edadMs, Nucleo.CARTEL_ABRIR_MS)
            const y0 = 52 - (h >> 1)
            dibujarRecuadro(x0, y0, x0 + w, y0 + h)
            return
        }
        dibujarRecuadro(x0, 44, x0 + w, 60)
        imprimirCentrado(t, 48, color)
    }

    // Línea de diagnóstico (solo con Nucleo.DIAGNOSTICO): imágenes por segundo, tiempo, estado, objetos del juego y
    // sprites del motor (debería ser 0).
    export function dibujarDiagnostico(imagenesPorSegundo: number, dt: number, estado: number, objetos: number): void {
        screen.fillRect(0, 113, 130, 7, ValoresJuego.COLOR_FONDO)
        screen.print("F" + imagenesPorSegundo + " D" + dt + " M" + estado + " O" + objetos
            + " S" + game.currentScene().allSprites.length, 1, 114, ValoresJuego.COLOR_TEXTO, image.font5)
    }
}
