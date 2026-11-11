// Plantilla: memoria del juego con versión y suma de control, los 5 mejores con iniciales, volumen.
// Un bloque de ValoresJuego.TAMANO_MEMORIA bytes con la clave «<ValoresJuego.ID>-save-v<ValoresJuego.VERSION_MEMORIA>»,
// y además el récord como número con la clave «<ValoresJuego.ID>-best-v1».
// Cuándo se escribe: solo con guardar(), y solo si los bytes empaquetados son distintos de los guardados (nunca en
// cada imagen ni en bucles: la memoria del aparato se gasta y necesita tiempo para ordenarse).
// El Flujo escribe «#volume» cuando se cierra el menú de pausa (escribirVolumen).
//
// Orden de los bytes (el byte bajo primero), parte del núcleo (TAMANO_NUCLEO = 56 bytes):
//   0  1  versión = ValoresJuego.VERSION_MEMORIA
//   1  1  suma de control: suma de los bytes 2 a TAMANO_MEMORIA - 1, módulo 256
//   2  4  récord
//   6  2  número de partidas terminadas (apuntarResultado)
//   8 45  los 5 mejores: 5 x (3 bytes de iniciales ASCII, 4 bytes de puntos, 2 bytes de valor extra del juego)
//  53  3  últimas iniciales escritas, ASCII A-Z (0 = ninguna; rellena la pantalla de iniciales)
//  56 ..  campos del juego: TAMANO_MEMORIA - 56 bytes, posición desde INICIO_JUEGO (leerU8(0) = byte 56)
// Si falta la clave o el largo, la versión o la suma de control no cuadran, todo empieza en cero. Si cambia el
// orden de los campos del juego, hace falta una VERSION_MEMORIA nueva (clave nueva; la memoria vieja se ignora).

namespace Memoria {
    export const TAMANO_NUCLEO = 56
    export const INICIO_JUEGO = 56
    const POS_RECORD = 2, POS_PARTIDAS = 6, POS_TABLA = 8, TAMANO_ENTRADA = 9, POS_ULTIMAS_INICIALES = 53
    export const CLAVE_VOLUMEN = "#volume"       // clave del sistema, la comparten todos los programas del aparato

    export interface Entrada { iniciales: string; puntos: number; extra: number }
    export interface Desenlace {
        nuevoRecord: boolean           // puntos > récord anterior
        puesto: number                 // 0..4 entre los 5 mejores, o -1 (también con menos de RECORDS_MIN_PUNTOS)
        puntos: number
        extra: number
    }

    export let record = 0
    export let partidas = 0
    export let tabla: Entrada[] = []   // ordenada por puntos, como mucho Nucleo.PUESTOS_RECORDS
    export let ultimasIniciales = ""   // "" = ninguna

    let buffer: Buffer = null          // copia de trabajo con los campos del juego; guardar() pone los del núcleo
    let guardado: Buffer = null        // los bytes tal como están en la memoria (null = nada guardado)
    let recordGuardado = -1            // valor con la clave del récord, -1 = ninguno
    let volumenGuardado = -2           // valor de «#volume», -1 = ninguno, -2 = aún no leído

    export function claveMemoria(): string { return ValoresJuego.ID + "-save-v" + ValoresJuego.VERSION_MEMORIA }
    export function claveRecord(): string { return ValoresJuego.ID + "-best-v1" }
    function tamano(): number { return Math.max(TAMANO_NUCLEO, ValoresJuego.TAMANO_MEMORIA) }

    function sumaControl(b: Buffer): number {
        let suma = 0
        for (let i = 2; i < b.length; i++) suma = (suma + b[i]) & 0xff
        return suma
    }

    function limitar(v: number, max: number): number {
        if (!(v > 0)) return 0
        v = Math.floor(v)
        return v > max ? max : v
    }

    function reiniciarValores(): void {
        record = 0; partidas = 0; tabla = []; ultimasIniciales = ""
        buffer = control.createBuffer(tamano())
    }

    // Lee el bloque y el récord. Devuelve true si encontró una memoria válida.
    export function cargar(): boolean {
        reiniciarValores()
        guardado = null
        const b = settings.readBuffer(claveMemoria())
        const bv = settings.readNumber(claveRecord())
        recordGuardado = (bv === undefined || bv === null) ? -1 : Math.floor(bv)
        let ok = false
        if (b && b.length == tamano() && b[0] == (ValoresJuego.VERSION_MEMORIA & 0xff) && b[1] == sumaControl(b)) {
            ok = true
            buffer.write(0, b)
            guardado = b
            record = b.getNumber(NumberFormat.Int32LE, POS_RECORD)
            partidas = b.getNumber(NumberFormat.UInt16LE, POS_PARTIDAS)
            for (let i = 0; i < Nucleo.PUESTOS_RECORDS; i++) {
                const o = POS_TABLA + i * TAMANO_ENTRADA
                const puntos = b.getNumber(NumberFormat.Int32LE, o + 3)
                if (puntos <= 0) break
                let iniciales = ""
                for (let k = 0; k < 3; k++) {
                    let c = b[o + k]
                    if (c < 65 || c > 90) c = 65
                    iniciales += String.fromCharCode(c)
                }
                tabla.push({ iniciales: iniciales, puntos: puntos, extra: b.getNumber(NumberFormat.UInt16LE, o + 7) })
            }
            let li = ""
            for (let k = 0; k < 3; k++) {
                const c = b[POS_ULTIMAS_INICIALES + k]
                if (c >= 65 && c <= 90) li += String.fromCharCode(c)
            }
            ultimasIniciales = li.length == 3 ? li : ""
        }
        if (recordGuardado > record) record = recordGuardado
        return ok
    }

    // Empaqueta los valores del núcleo en la copia de trabajo y la escribe, pero solo si los bytes cambiaron.
    // Devuelve true si escribió en la memoria.
    export function guardar(): boolean {
        if (!buffer) reiniciarValores()
        buffer[0] = ValoresJuego.VERSION_MEMORIA & 0xff
        buffer.setNumber(NumberFormat.Int32LE, POS_RECORD, limitar(record, 0x7fffffff))
        buffer.setNumber(NumberFormat.UInt16LE, POS_PARTIDAS, limitar(partidas, 65535))
        for (let i = 0; i < Nucleo.PUESTOS_RECORDS; i++) {
            const o = POS_TABLA + i * TAMANO_ENTRADA
            if (i < tabla.length) {
                const e = tabla[i]
                for (let k = 0; k < 3; k++) buffer[o + k] = k < e.iniciales.length ? e.iniciales.charCodeAt(k) : 65
                buffer.setNumber(NumberFormat.Int32LE, o + 3, limitar(e.puntos, 0x7fffffff))
                buffer.setNumber(NumberFormat.UInt16LE, o + 7, limitar(e.extra, 65535))
            } else {
                for (let k = 0; k < TAMANO_ENTRADA; k++) buffer[o + k] = 0
            }
        }
        for (let k = 0; k < 3; k++)
            buffer[POS_ULTIMAS_INICIALES + k] = ultimasIniciales.length == 3 ? ultimasIniciales.charCodeAt(k) : 0
        buffer[1] = sumaControl(buffer)
        let escrito = false
        if (!mismosBytes(buffer, guardado)) {
            settings.writeBuffer(claveMemoria(), buffer)
            guardado = buffer.slice(0, buffer.length)
            escrito = true
        }
        if (record > 0 && record != recordGuardado) {
            settings.writeNumber(claveRecord(), record)    // solo si mejora
            recordGuardado = record
            escrito = true
        }
        return escrito
    }

    function mismosBytes(a: Buffer, b: Buffer): boolean {
        if (!a || !b || a.length != b.length) return false
        for (let i = 0; i < a.length; i++) if (a[i] != b[i]) return false
        return true
    }

    // Cuenta una partida terminada, actualiza el récord y los 5 mejores, y guarda una vez.
    // Pon tus propios campos del juego ANTES de llamarla: así van en la misma escritura.
    // Si los puntos entran en la lista, se apuntan primero con las últimas iniciales (o «AAA»); ponerIniciales
    // las cambia después. Las partidas del tutorial nunca se apuntan.
    export function apuntarResultado(puntos: number, extra: number): Desenlace {
        puntos = Math.max(0, Math.floor(puntos))
        extra = limitar(extra, 65535)
        const o: Desenlace = { nuevoRecord: false, puesto: -1, puntos: puntos, extra: extra }
        partidas = limitar(partidas + 1, 65535)
        if (puntos > record) { record = puntos; o.nuevoRecord = true }
        if (puntos >= ValoresJuego.RECORDS_MIN_PUNTOS && puntos > 0) {
            let puesto = 0
            while (puesto < tabla.length && tabla[puesto].puntos >= puntos) puesto++
            if (puesto < Nucleo.PUESTOS_RECORDS) {
                tabla.insertAt(puesto, {
                    iniciales: ultimasIniciales.length == 3 ? ultimasIniciales : "AAA",
                    puntos: puntos, extra: extra
                })
                while (tabla.length > Nucleo.PUESTOS_RECORDS) tabla.pop()
                o.puesto = puesto
            }
        }
        guardar()
        return o
    }

    // Cambia las iniciales de una entrada provisional de los 5 mejores, las recuerda y guarda.
    export function ponerIniciales(puesto: number, iniciales: string): void {
        if (puesto < 0 || puesto >= tabla.length) return
        tabla[puesto].iniciales = iniciales
        ultimasIniciales = iniciales
        guardar()
    }

    // ---- campos del juego (posición desde INICIO_JUEGO; fuera de rango: leer da 0, escribir no hace nada) ----
    function ok(pos: number, n: number): boolean {
        return !!buffer && pos >= 0 && INICIO_JUEGO + pos + n <= buffer.length
    }
    export function leerU8(pos: number): number {
        return ok(pos, 1) ? buffer[INICIO_JUEGO + pos] : 0
    }
    export function escribirU8(pos: number, v: number): void {
        if (ok(pos, 1)) buffer[INICIO_JUEGO + pos] = limitar(v, 255)
    }
    export function leerU16(pos: number): number {
        return ok(pos, 2) ? buffer.getNumber(NumberFormat.UInt16LE, INICIO_JUEGO + pos) : 0
    }
    export function escribirU16(pos: number, v: number): void {
        if (ok(pos, 2)) buffer.setNumber(NumberFormat.UInt16LE, INICIO_JUEGO + pos, limitar(v, 65535))
    }
    export function leerI32(pos: number): number {
        return ok(pos, 4) ? buffer.getNumber(NumberFormat.Int32LE, INICIO_JUEGO + pos) : 0
    }
    export function escribirI32(pos: number, v: number): void {
        if (ok(pos, 4)) buffer.setNumber(NumberFormat.Int32LE, INICIO_JUEGO + pos, Math.floor(v) | 0)
    }
    export function bytesJuego(): number { return buffer ? buffer.length - INICIO_JUEGO : 0 }

    // ---- volumen («#volume», 0..255, lo comparten todos los programas) ----
    // Devuelve el valor guardado, o -1 si no hay ninguno.
    export function leerVolumen(): number {
        const v = settings.readNumber(CLAVE_VOLUMEN)
        volumenGuardado = (v === undefined || v === null) ? -1 : Math.floor(v)
        return volumenGuardado
    }

    // Escribe «#volume» solo si el valor es distinto del guardado.
    export function escribirVolumen(v: number): void {
        if (volumenGuardado == -2) leerVolumen()
        if (v == volumenGuardado) return
        settings.writeNumber(CLAVE_VOLUMEN, v)
        volumenGuardado = v
    }
}
