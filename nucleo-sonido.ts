// Plantilla: efectos de sonido, partitura de la intro, sintonías y volumen.
// Reglas del zumbador (piezo): una sola voz a la vez, tonos cortos y agudos (mejor entre 0,9 y 2,6 kHz; las notas
// más graves suenan flojo en el piezo del mini, las más agudas chillan), cada sonido termina con volumen 0, y solo
// se toca sin esperar, con music.playInstructions(0, buf): así nunca frena la imagen (en un juego no uses nunca
// music.playTone, playMelody ni las órdenes UntilDone). Una instrucción del mezclador tiene 12 bytes:
// onda u8, 0, Hz inicial u16, ms u16, volumen inicial u16, volumen final u16, Hz final u16; volumen de 0 a 1023.
// playInstructions no hace caso de music.setVolume, por eso cada bloque se construye con el escalón actual:
// pico de un efecto = 1023 * volumen / 255 (volumen de 0 a 255), pico de una melodía = 80 % de eso. Los bloques de
// efectos se reconstruyen en ponerEscalon; las notas de la partitura y las sintonías se ajustan al enviarlas.
// Los efectos del núcleo tienen números fijos (MENU_MOVER ... FIN_PARTIDA); un juego añade los suyos con definir()
// (números desde 5).
// Mientras se juega no suena música (los efectos se siguen oyendo); música solo en la intro, las sintonías y el
// fin de partida. Para callar todo: Sonido.detenerTodo(). Un juego nunca llama a music.stopAllSounds() (eso mete
// en el programa el reproductor de canciones entero, unos 14 700 bytes) ni a music.playMelody, playSong o play.

namespace Sonido {
    // Números de onda del mezclador: 1 triángulo, 2 sierra, 3 seno, 15 cuadrada al 50 %, 18 ruido.
    export const TRIANGULO = 1, SIERRA = 2, SENO = 3, CUADRADA = 15, RUIDO = 18
    // Números de los efectos del núcleo (definirEfectosBase los define en este orden).
    export const MENU_MOVER = 0, MENU_OK = 1, MENU_VOLVER = 2, EXITO = 3, FIN_PARTIDA = 4
    // Alturas de nota para el piezo
    export const A5 = 880, C6 = 1046, D6 = 1175, E6 = 1319, F6 = 1397, G6 = 1568, A6 = 1760, B6 = 1976,
        C7 = 2093, D7 = 2349, E7 = 2637, F7 = 2794
    const APAGADO_MS = 15                       // cola de cada efecto: del último volumen a 0

    let numeroEscalon = Nucleo.VOLUMEN_ESCALON_INICIAL
    const bufferEfectos: Buffer[] = []          // [número], construido para el escalón actual
    const duracionEfectos: number[] = []        // duración total de cada efecto
    const prioridadEfectos: number[] = []       // prioridad: un efecto nuevo necesita >= la del que suena
    const ondaEfectos: number[] = []
    const tramosEfectos: number[][] = []        // definición: hz0, hz1, ms de cada tramo
    let ocupadoHasta = 0                        // control.millis() cuando termina el sonido actual
    let prioridadOcupado = 0

    // Para todos los sonidos del mezclador (todos los bloques de playInstructions): es la orden interna de
    // music.stopAllSounds(). La plantilla nunca empieza melodías, canciones ni sonidos en bucle, así que el resto de
    // stopAllSounds no tenía nada que parar; llamarla metía en el programa el reproductor de canciones entero
    // (unos 14 700 bytes).
    // En la Calliope mini solo puede usarla el freno de emergencia de alMezclador: justo después de parar, el mezclador
    // no tiene nada que tocar y entrega un bloque vacío a la salida de sonido. Entonces la salida puede quedarse parada
    // hasta el próximo reinicio, y cada sonido nuevo se queda en la memoria hasta que se llena y el juego se cuelga.
    //% shim=music::stopPlaying
    function detenerMezclador(): void { }

    // Informe de la memoria: cuántas veces se ha limpiado (byte 0), tamaño (byte 8), bytes libres (byte 12).
    // En el simulador no hay informe (null).
    //% shim=pxt::getGCStats
    function informeMemoria(): Buffer { return null }

    const sonidosActivos: Buffer[] = []         // sonidos del mezclador que quizá aún suenan
    const finSonidos: number[] = []             // momento en que termina cada uno
    let ultimoFreno = 0                         // limpiezas contadas en el último freno (0: ninguno)

    // Entrega un bloque al mezclador. El mezclador lo lee mientras suena y cortarSonidos() escribe en él: no entregues
    // nunca un bloque que haga falta otra vez. Freno de emergencia: si queda libre menos de 1/8 de la memoria, para
    // el mezclador (como mucho una vez por limpieza).
    function alMezclador(b: Buffer): void {
        const ahora = control.millis()
        for (let i = sonidosActivos.length - 1; i >= 0; i--)
            if (finSonidos[i] <= ahora) { sonidosActivos.removeAt(i); finSonidos.removeAt(i) }
        const m = informeMemoria()
        if (m && m.getNumber(NumberFormat.UInt32LE, 12) * 8 < m.getNumber(NumberFormat.UInt32LE, 8)) {
            const pasada = m.getNumber(NumberFormat.UInt32LE, 0)
            if (pasada != ultimoFreno) { ultimoFreno = pasada; detenerMezclador() }
        }
        let ms = 50
        for (let o = 0; o < b.length; o += 12) ms += b.getNumber(NumberFormat.UInt16LE, o + 4)
        sonidosActivos.push(b)
        finSonidos.push(ahora + ms)
        music.playInstructions(0, b)
    }

    // Deja mudo cada sonido sin parar el mezclador: la onda 0 es silencio y, con 1 ms, los tramos siguientes terminan
    // enseguida. El simulador toca una copia del bloque, por eso allí (sin informe de la memoria) se para el mezclador.
    function cortarSonidos(): void {
        if (!informeMemoria()) detenerMezclador()
        while (sonidosActivos.length) {
            const b = sonidosActivos.pop()
            finSonidos.pop()
            for (let o = 0; o < b.length; o += 12) {
                b.setNumber(NumberFormat.UInt8LE, o, 0)
                b.setNumber(NumberFormat.UInt16LE, o + 4, 1)
            }
        }
    }

    // ---- volumen ----
    // Lee «#volume» (si falta: escalón 3 = 192, sin escribir nada; un valor raro va al escalón más cercano),
    // pone el volumen del mezclador y construye los bloques de efectos. El Flujo lo llama una vez al arrancar.
    export function preparar(): void {
        if (bufferEfectos.length == 0) definirEfectosBase()
        const v = Memoria.leerVolumen()
        numeroEscalon = v < 0 ? Nucleo.VOLUMEN_ESCALON_INICIAL : escalonCercano(v)
        music.setVolume(Nucleo.VOLUMEN_ESCALONES[numeroEscalon])
        reconstruir()
    }

    function escalonCercano(v: number): number {
        let mejor = 0
        for (let i = 1; i < Nucleo.VOLUMEN_ESCALONES.length; i++)
            if (Math.abs(Nucleo.VOLUMEN_ESCALONES[i] - v) < Math.abs(Nucleo.VOLUMEN_ESCALONES[mejor] - v)) mejor = i
        return mejor
    }

    export function escalon(): number { return numeroEscalon }            // 0..4
    export function cantidadEscalones(): number { return Nucleo.VOLUMEN_ESCALONES.length }

    // Pone el escalón, llama a music.setVolume y reconstruye todos los bloques de efectos. El Flujo escribe «#volume»
    // cuando se cierra el menú de pausa (solo si cambió).
    export function ponerEscalon(l: number): void {
        numeroEscalon = Math.max(0, Math.min(Nucleo.VOLUMEN_ESCALONES.length - 1, l))
        music.setVolume(Nucleo.VOLUMEN_ESCALONES[numeroEscalon])
        reconstruir()
    }

    export function valorVolumen(): number { return Nucleo.VOLUMEN_ESCALONES[numeroEscalon] } // 0..255 para «#volume»

    function picoEfectos(): number { return Math.idiv(1023 * Nucleo.VOLUMEN_ESCALONES[numeroEscalon], 255) }
    function picoMelodia(): number { return Math.idiv(picoEfectos() * 4, 5) }

    function escribir(b: Buffer, i: number, onda: number, hz0: number, ms: number,
        v0: number, v1: number, hz1: number): void {
        const o = i * 12
        b.setNumber(NumberFormat.UInt8LE, o, onda)
        b.setNumber(NumberFormat.UInt8LE, o + 1, 0)
        b.setNumber(NumberFormat.UInt16LE, o + 2, hz0)
        b.setNumber(NumberFormat.UInt16LE, o + 4, Math.max(1, ms))
        b.setNumber(NumberFormat.UInt16LE, o + 6, v0)
        b.setNumber(NumberFormat.UInt16LE, o + 8, v1)
        b.setNumber(NumberFormat.UInt16LE, o + 10, hz1)
    }

    // ---- efectos ----
    // Un efecto tiene hasta 4 tramos (hz0, hz1, ms de cada tramo). Cada tramo baja del pico al 70 %;
    // el último además termina con una cola de APAGADO_MS hasta 0 (dentro de la duración indicada).
    function construir(id: number): void {
        const tramos = tramosEfectos[id]
        const onda = ondaEfectos[id]
        const n = Math.idiv(tramos.length, 3)
        const pico = picoEfectos()
        const sostenido = Math.idiv(pico * 7, 10)
        const b = control.createBuffer((n + 1) * 12)
        let total = 0
        for (let s = 0; s < n; s++) {
            const hz0 = tramos[s * 3], hz1 = tramos[s * 3 + 1], ms = tramos[s * 3 + 2]
            total += ms
            if (s < n - 1) {
                escribir(b, s, onda, hz0, ms, pico, sostenido, hz1)
            } else {
                const apagado = Math.min(APAGADO_MS, ms >> 1)
                const cuerpo = ms - apagado
                const hzMedio = hz0 + Math.idiv((hz1 - hz0) * cuerpo, ms)
                escribir(b, s, onda, hz0, cuerpo, pico, sostenido, hzMedio)
                escribir(b, s + 1, onda, hzMedio, apagado, sostenido, 0, hz1)
            }
        }
        bufferEfectos[id] = b
        duracionEfectos[id] = total
    }

    function reconstruir(): void {
        for (let id = 0; id < tramosEfectos.length; id++) construir(id)
    }

    // Define un efecto y devuelve su número. prioridad: 1 (moverse en el menú) .. 6 (fin de partida);
    // onda: TRIANGULO/SIERRA/SENO/CUADRADA/RUIDO; tramos: [hz0, hz1, ms, ...] hasta 4 tramos. Un juego la llama al
    // principio de su propio espacio de nombres de efectos, por ejemplo:
    //     export const SALTO = Sonido.definir(2, Sonido.CUADRADA, [880, 1320, 60])
    export function definir(prioridad: number, onda: number, tramos: number[]): number {
        if (tramosEfectos.length == 0) definirEfectosBase()
        return anadir(prioridad, onda, tramos)
    }

    function anadir(prioridad: number, onda: number, tramos: number[]): number {
        const id = tramosEfectos.length
        tramosEfectos.push(tramos); ondaEfectos.push(onda); prioridadEfectos.push(prioridad)
        bufferEfectos.push(null); duracionEfectos.push(0)
        construir(id)
        return id
    }

    // Efectos del núcleo: moverse, aceptar y volver en el menú, éxito (paso del tutorial) y motivo del fin de partida.
    function definirEfectosBase(): void {
        anadir(1, CUADRADA, [1318, 1318, 25])                                         // MENU_MOVER
        anadir(2, CUADRADA, [1568, 1568, 40, 2093, 2093, 60])                         // MENU_OK
        anadir(2, CUADRADA, [1318, 988, 60])                                          // MENU_VOLVER
        anadir(4, CUADRADA, [1568, 1568, 50, 1976, 1976, 50, 2637, 2637, 50])         // EXITO
        anadir(6, TRIANGULO, [1568, 1568, 180, 1319, 1319, 180, 1046, 1046, 180, 784, 784, 180]) // FIN_PARTIDA
    }

    // Toca un efecto si su prioridad es >= la del que suena, o si el que suena ya terminó.
    // Una sola voz: un efecto o una sintonía que suena se deja mudo (cortarSonidos) antes de que empiece el nuevo;
    // durante la partitura de la intro los efectos solo se mezclan, así la partitura nunca se corta.
    export function tocar(id: number): void {
        if (numeroEscalon == 0 || id < 0 || id >= bufferEfectos.length || !bufferEfectos[id]) return
        const ahora = control.millis()
        const ocupado = ahora < ocupadoHasta
        if (ocupado && prioridadEfectos[id] < prioridadOcupado) return
        if (ocupado && !suenaPartitura) cortarSonidos()
        alMezclador(bufferEfectos[id].slice(0))
        ocupadoHasta = ahora + duracionEfectos[id]
        prioridadOcupado = prioridadEfectos[id]
    }

    // ---- partitura de la intro ----
    // El juego escribe su partitura con nota(...) dentro de la función que entrega al Flujo
    // (descripcion.partituraIntro); el bloque solo existe mientras dura la intro (unos 2,4 KB para 200 notas) y se
    // libera en detenerTodo. Una nota tiene 12 bytes: tiempo ms u16 (máximo 65 535), onda u8, envolvente u8, Hz u16, ms
    // u16, volumen de 0 a 1000 u16 y Hz final u16. Envolvente 0 = punteado (el volumen baja a 0 durante la nota);
    // envolvente 1 = ligado (sube en 15 ms, se mantiene del 100 al 60 % y baja en 40 ms); las notas de menos de 120 ms
    // son siempre punteadas.
    const BYTES_NOTA = 12
    export const MAX_NOTAS = 200
    let partitura: Buffer = null
    let cantidadNotas = 0
    let siguienteNota = 0
    let suenaPartitura = false

    // Añade una nota a la partitura que se está construyendo (solo vale dentro de la función componer).
    export function nota(t: number, onda: number, envolvente: number, hz: number,
        ms: number, volumen: number, hzFinal: number): void {
        if (!partitura || cantidadNotas >= MAX_NOTAS) return
        const o = cantidadNotas * BYTES_NOTA
        partitura.setNumber(NumberFormat.UInt16LE, o, Math.max(0, Math.min(65535, t)))
        partitura.setNumber(NumberFormat.UInt8LE, o + 2, onda)
        partitura.setNumber(NumberFormat.UInt8LE, o + 3, envolvente)
        partitura.setNumber(NumberFormat.UInt16LE, o + 4, hz)
        partitura.setNumber(NumberFormat.UInt16LE, o + 6, ms)
        partitura.setNumber(NumberFormat.UInt16LE, o + 8, volumen)
        partitura.setNumber(NumberFormat.UInt16LE, o + 10, hzFinal)
        cantidadNotas++
    }

    // Ordena por tiempo (las notas pueden escribirse desordenadas, por ejemplo por capas); una vez al empezar la intro.
    function ordenarPartitura(): void {
        const temporal = control.createBuffer(BYTES_NOTA)
        for (let i = 1; i < cantidadNotas; i++) {
            let j = i
            while (j > 0 && partitura.getNumber(NumberFormat.UInt16LE, (j - 1) * BYTES_NOTA)
                > partitura.getNumber(NumberFormat.UInt16LE, j * BYTES_NOTA)) {
                temporal.write(0, partitura.slice(j * BYTES_NOTA, BYTES_NOTA))
                partitura.write(j * BYTES_NOTA, partitura.slice((j - 1) * BYTES_NOTA, BYTES_NOTA))
                partitura.write((j - 1) * BYTES_NOTA, temporal)
                j--
            }
        }
    }

    // Construye las instrucciones del mezclador para una nota de la partitura con el escalón actual.
    function bufferNota(o: number, pico: number): Buffer {
        const onda = partitura.getNumber(NumberFormat.UInt8LE, o + 2)
        const envolvente = partitura.getNumber(NumberFormat.UInt8LE, o + 3)
        const hz = partitura.getNumber(NumberFormat.UInt16LE, o + 4)
        const ms = partitura.getNumber(NumberFormat.UInt16LE, o + 6)
        const v = Math.idiv(partitura.getNumber(NumberFormat.UInt16LE, o + 8) * pico, 1000)
        const hzFinal = partitura.getNumber(NumberFormat.UInt16LE, o + 10)
        if (envolvente == 1 && ms >= 120) {
            const b = control.createBuffer(36)
            const sostenido = Math.idiv(v * 3, 5)
            escribir(b, 0, onda, hz, 15, 0, v, hz)
            escribir(b, 1, onda, hz, ms - 55, v, sostenido, hzFinal)
            escribir(b, 2, onda, hzFinal, 40, sostenido, 0, hzFinal)
            return b
        }
        const b = control.createBuffer(12)
        escribir(b, 0, onda, hz, ms, v, 0, hzFinal)
        return b
    }

    // Construye la partitura con la función componer del juego (llama a nota(...)) y la empieza en t = 0.
    // El Flujo llama a actualizarPartitura(t) en cada imagen con el tiempo de la intro.
    export function iniciarPartitura(componer: () => void): void {
        detenerTodo()
        if (!componer) return
        partitura = control.createBuffer(MAX_NOTAS * BYTES_NOTA)
        cantidadNotas = 0
        componer()
        ordenarPartitura()
        siguienteNota = 0
        suenaPartitura = true
        ocupadoHasta = 0
    }

    // Toca las notas que tocan ahora; las que llegan más de Nucleo.PARTITURA_TARDE_MS tarde se saltan (no se
    // recuperan tras un salto como Nucleo.INTRO_INICIO_MS o una imagen atascada).
    export function actualizarPartitura(t: number): void {
        if (!suenaPartitura || !partitura) return
        if (numeroEscalon == 0) {
            while (siguienteNota < cantidadNotas
                && partitura.getNumber(NumberFormat.UInt16LE, siguienteNota * BYTES_NOTA) <= t) siguienteNota++
            return
        }
        const pico = picoMelodia()
        while (siguienteNota < cantidadNotas) {
            const o = siguienteNota * BYTES_NOTA
            const t0 = partitura.getNumber(NumberFormat.UInt16LE, o)
            if (t0 > t) break
            if (t - t0 <= Nucleo.PARTITURA_TARDE_MS) alMezclador(bufferNota(o, pico))
            siguienteNota++
        }
    }

    export function notasPartitura(): number { return cantidadNotas }

    // Deja mudos todos los sonidos y termina la partitura (libera su bloque).
    export function detenerTodo(): void {
        suenaPartitura = false
        partitura = null
        cantidadNotas = 0
        siguienteNota = 0
        ocupadoHasta = 0
        cortarSonidos()
    }

    // ---- sintonías (un bloque cada una; cualquier efecto las corta) ----
    // Tarjeta del estudio: C6 E6 G6 C7 (58 ms cada una, cuadrada) + C7 mantenido 600 ms (seno, ligado),
    // 60 ms de silencio y una confirmación G6 de 120 ms, a la vez que la línea bajo el nombre del estudio.
    export function sintoniaEstudio(): void {
        detenerTodo()
        if (numeroEscalon == 0) return
        const pico = picoMelodia()
        const b = control.createBuffer(14 * 12)
        let n = 0
        const sintonia = [C6, E6, G6, C7]
        const fuerte85 = Math.idiv(pico * 85, 100)
        for (let i = 0; i < 4; i++) {
            escribir(b, n++, CUADRADA, sintonia[i], 58, fuerte85, 0, sintonia[i])
            escribir(b, n++, CUADRADA, sintonia[i], 2, 0, 0, sintonia[i])
        }
        const sostenido = Math.idiv(pico * 3, 5)
        escribir(b, n++, SENO, C7, 15, 0, pico, C7)
        escribir(b, n++, SENO, C7, 545, pico, sostenido, C7)
        escribir(b, n++, SENO, C7, 40, sostenido, 0, C7)
        escribir(b, n++, CUADRADA, G6, 60, 0, 0, G6)
        escribir(b, n++, CUADRADA, G6, 120, Math.idiv(pico * 4, 5), 0, G6)
        alMezclador(b.slice(0, n * 12))
        ocupadoHasta = control.millis() + 1020
        prioridadOcupado = 0
    }

    // Motivo del título: las alturas dadas una vez como negras (pulsoMs cada una, 0 = silencio), con seno, y luego
    // silencio. Sin argumentos: una figura neutra que sube. Cada juego debería pasar su propio motivo.
    export function tocarMotivoTitulo(alturas?: number[], pulsoMs?: number): void {
        if (suenaPartitura) { suenaPartitura = false; partitura = null }
        cortarSonidos()
        if (numeroEscalon == 0) return
        if (!alturas || alturas.length == 0) alturas = [C6, E6, G6, 0, E6, G6, C7]
        const pulso = pulsoMs && pulsoMs >= 120 ? pulsoMs : 600
        const pico = picoMelodia()
        const b = control.createBuffer(alturas.length * 3 * 12)
        let n = 0
        for (let i = 0; i < alturas.length; i++) {
            const hz = alturas[i]
            const v = hz ? pico : 0
            const sostenido = Math.idiv(v * 3, 5)
            const ultimo = i == alturas.length - 1
            escribir(b, n++, SENO, hz || E6, 15, 0, v, hz || E6)
            escribir(b, n++, SENO, hz || E6, (ultimo ? pulso + 200 : pulso) - 55, v, sostenido, hz || E6)
            escribir(b, n++, SENO, hz || E6, 40, sostenido, 0, hz || E6)
        }
        alMezclador(b)
        ocupadoHasta = control.millis() + pulso * alturas.length + 200
        prioridadOcupado = 0
    }
}
