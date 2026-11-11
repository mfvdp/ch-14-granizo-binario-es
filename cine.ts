// Escenas de la intro y fondo del título. La plantilla lleva el marco: línea de tiempo con el reloj real, franjas,
// OMITIR, barra de avance, subtítulos tecleados, saltar con A o B, y después su tarjeta del estudio con la figura del
// Calliope Hacker (6 s) y el título. Nada de eso se repite aquí.
//
// Seis escenas, 8/10/10/12/11/7 s = 58 000 ms (cortes a los 8/18/28/40/51 s):
//   1 terminal (líneas tecleadas, alarma del escáner, luz que corre)
//   2 el cuarto del Calliope Hacker (paleta del estudio, la figura con Flujo.dibujarHacker, alarma en el monitor,
//     iris que entra en el monitor)
//   3 dentro de la pantalla (lluvia de datos, núcleo hexagonal, dos pulsos de la paleta ALARMA)
//   4 los paquetes caen sobre el núcleo (dos impactos)
//   5 cuatro bits (sube la consola, seis rayos al paquete más cercano que coincide, combo, luz que corre, PEM)
//   6 cinco sectores (autopista de datos, firewall), negro + cursor
// Zona de imagen y 12 a 85 (dos líneas de subtítulos desde y 86); línea del núcleo y 84-85; consola y 60 a 85 en la
// escena 5. La paleta solo cambia en una marca (cambiarPaleta, nunca en cada imagen): primero la paleta INTRO, en la
// escena 2 la del estudio, desde la escena 3 otra vez INTRO, con dos pulsos ALARMA de 150 ms (a los 21,0 y a
// los 22,5 s). Todo se dibuja con órdenes; las únicas imágenes están en graficos.ts y en la plantilla (la figura). Las
// tablas de paquetes y rayos de las escenas 4 y 5 están en hex; también las lee el programa de prueba de los autores.

namespace Cine {
    // inicio de cada escena en el tiempo de la intro (ms): 0, 8000, 18000, 28000,
    // 40000, 51000 (Valores.INTRO_ESCENAS_MS = 58000)
    const E4_MS = 28000, E5_MS = 40000

    export const escenasIntro: Flujo.Escena[] = [
        { ms: 8000, alDibujar: escena1, linea: "I1A", lineaMs: 1500, linea2: "I1B", linea2Ms: 4500 },
        { ms: 10000, alDibujar: escena2, linea: "I2A", lineaMs: 1500, linea2: "I2B", linea2Ms: 5500 },
        { ms: 10000, alDibujar: escena3, linea: "I3A", lineaMs: 800, linea2: "I3B", linea2Ms: 3200 },
        { ms: 12000, alDibujar: escena4, linea: "I4A", lineaMs: 1000, linea2: "I4B", linea2Ms: 7000 },
        { ms: 11000, alDibujar: escena5, linea: "I5A", lineaMs: 500, linea2: "I5B", linea2Ms: 5000 },
        { ms: 7000, alDibujar: escena6, linea: "I6A", lineaMs: 800, linea2: "I6B", linea2Ms: 3500 },
    ]

    // ------------------------------------------------------------------ marca de paleta (solo cuando cambia)
    let tipoPaleta = 0                                // 0 INTRO, 1 paleta del estudio (cuarto), 2 ALARMA
    function cambiarPaleta(k: number): void {
        if (k == tipoPaleta) return
        tipoPaleta = k
        if (k == 1) Graficos.ponerPaletaCuarto()
        else if (k == 2) Graficos.ponerPaletaAlarma()
        else Graficos.ponerPaletaIntro()
    }

    export function iniciarIntro(): void { tipoPaleta = 0; Graficos.ponerPaletaIntro() }
    // aspecto(Estudio) vuelve a poner la paleta del sector 1; después la tarjeta pone su propia paleta
    export function detenerIntro(): void { }

    function rellenar(c: number): void { screen.fillRect(0, 12, 160, 96, c) }

    // máquina de escribir propia para las líneas del terminal (30 ms por letra, solo ASCII, sin catálogo): devuelve
    // cuántas letras se ven; el trozo de texto se guarda (no hay texto nuevo en cada imagen mientras no cambia)
    let tecleoTexto = "", tecleoN = -1, tecleoParte = ""
    function teclearLinea(s: string, x: number, y: number, inicioMs: number, ahora: number, color: number): number {
        if (ahora < inicioMs) return -1
        let n = Math.idiv(ahora - inicioMs, 30) + 1
        if (n >= s.length) { screen.print(s, x, y, color, image.font8); return s.length }
        if (s != tecleoTexto || n != tecleoN) { tecleoTexto = s; tecleoN = n; tecleoParte = s.substr(0, n) }
        screen.print(tecleoParte, x, y, color, image.font8)
        return n
    }

    // ------------------------------------------------------------------ escena 1: terminal (0 a 8 s)
    const TERMINAL = ["> RED.CONECTAR ... OK", "> NUCLEO.ESCANEAR",
        "> 0x00 0x00 0x00 0x00", "> 0x1F 0x4A 0x0B 0x0E"]
    const TERMINAL_MS = [600, 2000, 3600, 5000]
    const LINEA_ALARMA = "!! 0xFF 0xFF 0xFF 0xFF"

    function escena1(t: number, local: number): void {
        cambiarPaleta(0)
        rellenar(Graficos.CAMPO)
        if (local >= 600) Graficos.dibujarLluvia(6, 25, local, Graficos.LINEAS, Graficos.LINEAS, 7, 12, 86)
        let cx = 8, cy = 20
        for (let k = 0; k < 4; k++) {
            const n = teclearLinea(TERMINAL[k], 8, 20 + 10 * k, TERMINAL_MS[k], local, Graficos.ACENTO)
            if (n < 0) break
            cy = 20 + 10 * k
            cx = 8 + 6 * n
            // línea terminada: a la línea siguiente
            if (n == TERMINAL[k].length && (k == 3 || local < TERMINAL_MS[k + 1])) { cx = 8; cy += 10 }
        }
        let colorCursor = Graficos.ACENTO
        if (local >= 6000) {                                  // salta el escáner: la línea 5 de golpe, cursor rojo
            screen.print(LINEA_ALARMA, 8, 60, Graficos.PELIGRO, image.font8)
            // luz que corre a 120 px/s por la línea
            const bx = 8 + Math.idiv((local - 6000) * 120, 1000) % 132
            screen.fillRect(bx, 59, 12, 10, Graficos.PELIGRO)
            screen.fillRect(bx + 11, 59, 1, 10, Graficos.BLANCO)
            cx = 8 + 6 * LINEA_ALARMA.length; cy = 60; colorCursor = Graficos.PELIGRO
        }
        if ((local % 500) < 250) screen.fillRect(cx, cy, 6, 8, colorCursor)
        if (local < 600) Animacion.dibujarIris(80, 60,
            Animacion.mezclar(0, 100, Animacion.suaveFinal(Animacion.avance(local, 0, 600))), Graficos.TINTA)
    }

    // ------------------------------------------------------------------ escena 2: el cuarto (8 a 18 s)
    // Colores del estudio: 15 tinta, 12 pared con luz, 8/9 madera, 1 blanco, 7 rojo, 3 turquesa, 6 azul, 13 negro
    function escena2(t: number, local: number): void {
        cambiarPaleta(1)
        const s = screen
        const alarma = local >= 5000 && local < 6500
        const camara = Animacion.avance(local, 0, 10000) // la cámara se desliza despacio
        rellenar(15)
        // brillo del monitor en la pared: elipse de líneas alrededor de (90, 40), radio 34 x 18; las filas bajan 1 px
        // cada 350 ms (líneas de barrido), respira ±3 px, roja en la alarma
        const br = Math.idiv(Animacion.triangulo(local, 1300) * 6, 1000) - 3, bajadaFilas = Math.idiv(local, 350) & 3
        for (let k = 0; k < 9; k++) {
            const dy = -17 + 4 * k + bajadaFilas, hw = Math.idiv(34 * Animacion.raiz(324 - dy * dy), 18) + br
            s.fillRect(90 - hw, 40 + dy, 2 * hw, 2, alarma ? 7 : 12)
        }
        // ventana con cielo de noche, luna, estrellas y lluvia (se mueve +8 / -4 px); estante con tres libros (-6 px)
        const wx = 104 + Math.idiv(8 * camara, 1000), wy = 16 - Math.idiv(4 * camara, 1000)
        s.fillRect(wx, wy, 40, 28, 13)
        s.fillRect(wx + 2, wy + 2, 36, 24, 12)
        s.fillCircle(wx + 30, wy + 8, 4, 1)
        const tw = Math.idiv(local, 700)
        if (tw % 3 != 0) s.setPixel(wx + 7, wy + 6, 1)
        if (tw % 4 != 1) s.setPixel(wx + 13, wy + 21, 1)
        if (tw % 5 != 2) s.setPixel(wx + 27, wy + 19, 1)
        const bajadaLluvia = Math.idiv(local * 100, 1000)                // lluvia detrás del cristal, 100 px/s
        for (let i = 0; i < 12; i++) {
            const y = (i * 37 + bajadaLluvia) % 24
            if (y < 21) s.fillRect(wx + 3 + (i * 11) % 34, wy + 2 + y, 1, 3, 5)
        }
        s.fillRect(wx + 19, wy + 2, 2, 24, 13)
        s.fillRect(wx + 2, wy + 13, 36, 2, 13)
        // armario de servidores a la derecha del escritorio: cuatro módulos con luces de estado que parpadean (en la
        // alarma todas rojas y rápidas)
        s.fillRect(124, 47, 22, 33, 11)
        s.fillRect(126, 49, 18, 29, 13)
        const q = Math.idiv(local, alarma ? 100 : 230)
        for (let u = 0; u < 4; u++) {
            s.fillRect(127, 50 + 7 * u, 16, 1, 11)
            for (let l = 0; l < 3; l++) {
                const h = (q * 7 + u * 5 + l * 3 + ((q * (u + 2)) >> 2)) % 5
                if (h < 3) s.fillRect(137 + 2 * l, 53 + 7 * u, 1, 1, alarma ? 7 : l == 2 ? 2 : 3)
            }
        }
        const sx = 10 - Math.idiv(6 * camara, 1000)
        s.fillRect(sx, 22, 40, 3, 8)
        s.fillRect(sx + 4, 13, 4, 9, 3)
        s.fillRect(sx + 9, 15, 3, 7, 6)
        s.fillRect(sx + 13, 14, 4, 8, 7)
        // suelo con tablas que se separan 1 px cada segundo
        s.fillRect(0, 80, 160, 28, 9)
        s.fillRect(0, 80, 160, 1, 13)
        const sp = 12 + Math.idiv(local, 1000)
        for (let y = 80 + (sp >> 1); y < 108; y += sp) s.fillRect(0, y, 160, 1, 8)
        // el Calliope Hacker se inclina hacia delante a los 13,0 s (x + 1, 400 ms un píxel más abajo) y se queda
        // ante la pantalla
        const lx = local >= 5000 ? 1 : 0, ly = local >= 5000 && local < 5400 ? 1 : 0
        Flujo.dibujarHacker(48 + lx, 40 + ly)
        const mx = 81 + lx, my = 43 + ly
        const rojo = alarma && (local - 5000) % 500 < 150 // el monitor tres veces rojo, 150 ms encendido y 350 apagado
        if (rojo) s.fillRect(mx, my, 18, 12, 7)
        else {   // código tecleado una y otra vez (30 ms por columna)
            const p = Math.idiv(local, 30) % 120
            if (p < 108) {
                const ln = Math.idiv(p, 18), columna = p % 18
                s.fillRect(mx + columna, my + 1 + 2 * ln, 18 - columna, 1, 15)
                s.fillRect(mx, my + 2 + 2 * ln, 18, 10 - 2 * ln, 15)
            }
        }
        // LED del corazón del Calliope mini: encendidos 500 ms y apagados 500 ms (en la alarma, 100 ms)
        const periodo = alarma ? 200 : 1000
        if (local % periodo >= (periodo >> 1)) s.fillRect(mx + 24, my + 9, 3, 3, 6)
        if (local >= 5200 && local < 5600) s.fillRect(52 + lx, 71 + ly, 2, 1, 1)   // la oreja del gato se mueve
        if (local >= 8000) {
            Animacion.dibujarIris(90, 49,
                Animacion.mezclar(100, 6, Animacion.suaveInicio(Animacion.avance(local, 8000, 10000))), 15)
        }
    }

    // ------------------------------------------------------------------ escena 3: dentro de la pantalla (18 a 28 s)
    function escena3(t: number, local: number): void {
        const alarma = (local >= 3000 && local < 3150) || (local >= 4500 && local < 4650)
        cambiarPaleta(alarma ? 2 : 0)
        rellenar(Graficos.CAMPO)
        // lluvia a 60 px/s; desde los 24,0 s a 90 px/s sin salto: tiempo efectivo en la escala de 90 px/s
        const d = local < 6000 ? Math.idiv(local * 60, 1000) : 360 + Math.idiv((local - 6000) * 90, 1000)
        const enRojo = local >= 3000
        // desde los 21,0 s colas rojas: ESPECIAL es rojo oscuro en INTRO y en ALARMA («Luego todo se pone rojo», I3B)
        Graficos.dibujarLluvia(12, 90, Math.idiv(d * 1000, 90), enRojo ? Graficos.PELIGRO : Graficos.ACENTO,
            enRojo ? Graficos.ESPECIAL : Graficos.LINEAS, 3, 12, 84, enRojo ? 2 : 0)
        Graficos.dibujarNucleoHexagonal(80, 72, 12, 3, local < 6000 ? t % 1000 : (local % 250) * 4)
        Graficos.dibujarLineaNucleo(84, false, t % 1000)
        if (local < 600) Animacion.dibujarIris(80, 60,
            Animacion.mezclar(6, 100, Animacion.suaveFinal(Animacion.avance(local, 0, 600))), Graficos.TINTA)
    }

    // ------------------------------------------------------------------ escenas 4 y 5: paquetes y bits (28 a 51 s)
    // INTRO_PAQUETES, por paquete: tipo (Paquete), valor, aux, carril, momento de aparición, velocidad en px/s.
    // - momento de aparición: en décimas de segundo desde el inicio de la escena 4 (a los 28 s)
    // - posición: y = -2 + v * (t - aparición) hasta los 40 s; después, a media velocidad (como ritmoPct 50)
    // - línea de impacto: y de arriba 72 en la escena 4 (línea del núcleo 84) y 46 en la escena 5 (línea del núcleo de
    //   la consola 58); zona de aviso 50 / 24
    export const INTRO_PAQUETES = hex`
        01090002070e 01060004160e 020a00005006 010d00035606 030700055c06
        010300016206 010b00026806 050705046e06 010500017d06 020c00059106`
    // INTRO_RAYOS, por rayo: momento (en décimas de segundo desde el inicio de la escena 5, a los 40 s), patrón,
    // paquete (fila de INTRO_PAQUETES) y puntos:
    // 11 (1011) -> 3 (1 cambio, BIT) -> 15 - 7 = 8 -> 13 -> 7^5 = 2 -> A = 10 (1 cambio, BIT, x3)
    // puntos: +10 +25 +40 +20 +50 +90
    export const INTRO_RAYOS = hex`260b060a 2e030519 35080428 3c0d0314 43020732 4a0a025a`
    const N_PAQUETES = 10, N_RAYOS = 6, PEM_MS = 50000, BITS_MS = [41500, 42300, 43100]

    function apareceMs(k: number): number { return E4_MS + 100 * INTRO_PAQUETES[6 * k + 4] }
    function rayoMs(j: number): number { return E5_MS + 100 * INTRO_RAYOS[4 * j] }
    function introX(k: number): number { return Valores.PAQUETE_X0 + Valores.ANCHO_CARRIL * INTRO_PAQUETES[6 * k + 3] }
    function introY(k: number, t: number): number {
        const t0 = apareceMs(k), v = INTRO_PAQUETES[6 * k + 5]
        return -2 + Math.idiv(v * Math.max(0, Math.min(t, E5_MS) - t0), 1000)
            + Math.idiv(v * Math.max(0, t - Math.max(t0, E5_MS)), 2000)
    }
    // contacto con el núcleo en la escena 4 (y de arriba 72 = 74 px desde la aparición); después de los 40 s, ninguno
    function impactoMs(k: number): number {
        const v = INTRO_PAQUETES[6 * k + 5], l = apareceMs(k) + Math.idiv(74000 + v - 1, v)
        return l < E5_MS ? l : 999999
    }
    // desde este momento el paquete ya no está: impacto, rayo o PEM
    function finMs(k: number): number {
        let e = Math.min(impactoMs(k), PEM_MS)
        for (let j = 0; j < N_RAYOS; j++) if (INTRO_RAYOS[4 * j + 2] == k) e = Math.min(e, rayoMs(j))
        return e
    }
    function anillosEn(t: number): number {
        let r = Valores.NUCLEO_MAX
        for (let k = 0; k < N_PAQUETES; k++) if (impactoMs(k) <= t) r--
        return r
    }
    // destello del núcleo y temblor del campo (300 ms, 3 px) tras un impacto; temblor del PEM 150 ms, 1 px
    function desdeImpacto(t: number): number {
        let a = 999999
        for (let k = 0; k < N_PAQUETES; k++) { const l = impactoMs(k); if (t >= l && t - l < a) a = t - l }
        return a
    }
    let temblorX = 0, temblorY = 0
    function temblar(t: number): void {
        temblorX = 0; temblorY = 0
        const a = desdeImpacto(t), e = t - PEM_MS
        let amplitud = 0
        if (a < 300) amplitud = Math.idiv(3 * (300 - a) + 299, 300)
        else if (e >= 0 && e < 150) amplitud = 1
        if (amplitud == 0) return
        const w = 2 * amplitud + 1, q = t >> 5
        temblorX = (q * 7) % w - amplitud; temblorY = (q * 13 + 5) % w - amplitud
    }

    // chispas siempre iguales (sin azar): n píxeles desde (x, y), de 40 a 80 px/s hacia fuera, gravedad 120 px/s²;
    // haciaArriba = solo hacia arriba
    const COS = hex`c8bb9664320d000d326496bb`   // 100 + 100 cos(30 k grados), k 0..11; seno = cos(k + 9)
    function lanzarChispas(t: number, t0: number, x: number, y: number, n: number, vida: number,
        c1: number, c2: number, haciaArriba: boolean): void {
        const dt = t - t0
        if (dt < 0 || dt >= vida) return
        for (let k = 0; k < n; k++) {
            const a = Math.idiv(k * 12, n) + (t0 & 3)
            const dx = COS[a % 12] - 100, sp = 40 + (k * 17) % 41
            let dy = COS[(a + 9) % 12] - 100
            if (haciaArriba && dy > 0) dy = -dy
            screen.setPixel(x + Math.idiv(dx * sp * dt, 100000),
                y + Math.idiv(dy * sp * dt, 100000) + Math.idiv(60 * dt * dt, 1000000), k & 1 ? c1 : c2)
        }
    }

    // los paquetes de la intro (con temblor); dibujarChispas, debajo: chispas de impactos, aciertos y PEM
    function dibujarPaquetes(t: number, impactoY: number, avisoY: number): void {
        const parpadeo = (t % (2 * Valores.AVISO_PARPADEO_MS)) < Valores.AVISO_PARPADEO_MS
        for (let k = 0; k < N_PAQUETES; k++) {
            if (t < apareceMs(k) || t >= finMs(k)) continue
            const y = introY(k, t), r = 6 * k
            Graficos.dibujarPaquete(introX(k) + temblorX, y + temblorY,
                INTRO_PAQUETES[r], INTRO_PAQUETES[r + 1], INTRO_PAQUETES[r + 2], 0, y >= avisoY && parpadeo, false)
        }
    }
    function dibujarChispas(t: number): void {
        for (let k = 0; k < N_PAQUETES; k++) {
            const cx = introX(k) + 11, e = finMs(k)
            if (e == impactoMs(k)) {
                lanzarChispas(t, e, cx, Valores.INTRO_LINEA_NUCLEO_Y, Valores.CH_IMPACTO, Valores.CH_IMPACTO_MS,
                    Graficos.PELIGRO, Graficos.PELIGRO, true)
            } else if (e <= PEM_MS) {
                lanzarChispas(t, e, cx, introY(k, e) + 6, Valores.CH_ACIERTO,
                    e == PEM_MS ? 300 : Valores.CH_ACIERTO_MS, Graficos.BORDE_PAQUETE, Graficos.BLANCO, false)
            }
        }
    }

    function escena4(t: number, local: number): void {
        cambiarPaleta(0)
        temblar(t)
        rellenar(Graficos.CAMPO)
        Graficos.dibujarLluvia(6, 40, t, Graficos.LINEAS, Graficos.LINEAS, 5, 12, 84)
        const tocado = desdeImpacto(t) < Valores.IMPACTO_EFECTO_MS
        Graficos.dibujarNucleoHexagonal(80, 72, 12, anillosEn(t), t % 1000, tocado)
        dibujarPaquetes(t, Valores.INTRO_IMPACTO_Y4, Valores.INTRO_AVISO_Y4)
        if (tocado) screen.fillRect(0, Valores.INTRO_LINEA_NUCLEO_Y, 160, 2, Graficos.PELIGRO)
        else Graficos.dibujarLineaNucleo(Valores.INTRO_LINEA_NUCLEO_Y, false, t % 1000)
        dibujarChispas(t)
    }

    // Patrón de la consola en el tiempo t de la intro: los bits 8, 2 y 1 se encienden a los 41,5 / 42,3 / 43,1 s; antes
    // de cada rayo, los cambios (separados 40 ms, el último 150 ms antes del rayo); de 48,2 a 50,0 s, una luz que corre
    // de un bit al siguiente (8, 4, 2, 1, 2, 4 ...).
    function patronEn(t: number): number {
        if (t >= PEM_MS) return 0
        if (t >= 48200) { const s = Math.idiv(t - 48200, 200) % 6; return 8 >> (s < 4 ? s : 6 - s) }
        let p = 0
        if (t >= BITS_MS[0]) p |= 8
        if (t >= BITS_MS[1]) p |= 2
        if (t >= BITS_MS[2]) p |= 1
        for (let j = 1; j < N_RAYOS; j++) {
            const distintos = INTRO_RAYOS[4 * j - 3] ^ INTRO_RAYOS[4 * j + 1]
            let nb = 0
            for (let b = 8; b > 0; b >>= 1) if (distintos & b) nb++
            let n = 0
            for (let b = 8; b > 0; b >>= 1) {
                if (distintos & b) {
                    if (t >= rayoMs(j) - 150 - 40 * (nb - 1 - n)) p ^= b
                    n++
                }
            }
        }
        return p
    }
    function cambiosRayo(j: number): number {
        let d = INTRO_RAYOS[4 * j + 1] ^ (j > 0 ? INTRO_RAYOS[4 * j - 3] : 0), n = 0
        while (d) { n += d & 1; d >>= 1 }
        return n
    }
    let flotantes: string[] = []
    let textosSuma: string[] = []
    const TEXTOS_GRADO_INTRO = ["x1", "x2", "x3"]

    function escena5(t: number, local: number): void {
        cambiarPaleta(0)
        temblar(t)
        rellenar(Graficos.CAMPO)
        Graficos.dibujarLluvia(6, 40, t, Graficos.LINEAS, Graficos.LINEAS, 5, 12, 60)
        const cima = Animacion.mezclar(86, Valores.INTRO_CONSOLA_Y,
            Animacion.suaveFinal(Animacion.avance(local, 0, 600)))
        if (cima > Valores.INTRO_CONSOLA_Y) Graficos.dibujarNucleoHexagonal(80, 72, 12, 1, t % 1000)
        dibujarPaquetes(t, Valores.INTRO_IMPACTO_Y5, Valores.INTRO_AVISO_Y5)
        // rayos (120 ms) desde el puerto encima de la consola hasta el centro del objetivo
        for (let j = 0; j < N_RAYOS; j++) {
            const st = rayoMs(j), k = INTRO_RAYOS[4 * j + 2]
            if (t >= st && t < st + 120) Graficos.dibujarRayoDesde(80, cima - 3, introX(k) + 11, introY(k, st) + 6)
        }
        // anillos del PEM alrededor del puerto; la consola tapa la mitad de abajo
        if (t >= PEM_MS && t < PEM_MS + Valores.ANILLO_PEM_MS) {
            const g = Math.idiv(Valores.ANILLO_PEM_CRECE * (t - PEM_MS), Valores.ANILLO_PEM_MS)
            screen.drawCircle(80, cima - 2, Valores.ANILLO_PEM_R0 + g, Graficos.BLANCO)
            screen.drawCircle(80, cima - 2, Valores.ANILLO_PEM_R0 + Valores.ANILLO_PEM_DR + g, Graficos.BRILLO_NUCLEO)
            screen.drawCircle(80, cima - 2, Valores.ANILLO_PEM_R0 + 2 * Valores.ANILLO_PEM_DR + g, Graficos.ACENTO)
        }
        // consola (la de 4 bits del juego, 26 px de alto: y 60 a 85 cuando ya ha subido): línea del núcleo, núcleo con
        // un anillo, celdas, suma, combo
        screen.fillRect(0, cima, 160, 108 - cima, Graficos.TINTA)
        Graficos.dibujarLineaNucleo(cima - 2, false, t % 1000)
        Graficos.dibujarNucleo(Valores.NUCLEO_CX, cima + Valores.NUCLEO_CY - Valores.CONSOLA_Y, 1, t % 1000, false)
        const pat = patronEn(t)
        Graficos.dibujarCeldas(pat, false, 0, false, 0, cima)
        if (!textosSuma[pat]) textosSuma[pat] = "=" + pat
        screen.print(textosSuma[pat], Valores.TUT_SUMA_X, cima + 1, Graficos.BLANCO, image.font8)
        let hechos = 0
        for (let j = 0; j < N_RAYOS; j++) if (t >= rayoMs(j)) hechos++
        if (hechos > 0) {
            const grado = hechos >= 6 ? 2 : hechos >= 3 ? 1 : 0
            screen.print(TEXTOS_GRADO_INTRO[grado], Valores.TUT_SUMA_X, cima + 12,
                grado > 0 ? Graficos.AMARILLO : Graficos.APAGADO, image.font8)
        }
        dibujarChispas(t)
        // flotantes: puntos en el objetivo (suben 10 px en 400 ms, duran 700 ms) y grados nuevos x2 / x3 sobre el combo
        for (let j = 0; j < N_RAYOS; j++) {
            const a = t - rayoMs(j)
            if (a < 0 || a >= 700) continue
            const subida = Math.idiv(10 * Math.min(a, 400), 400), k = INTRO_RAYOS[4 * j + 2]
            if (!flotantes[j]) {
                flotantes[j] = "+" + INTRO_RAYOS[4 * j + 3]
                    + (cambiosRayo(j) == 1 ? " BIT" : "")
            }
            const s = flotantes[j]
            const x = Math.max(Valores.FLOTANTE_X_MIN,
                Math.min(introX(k) + 11 - 3 * s.length, Valores.FLOTANTE_X_MAX - 6 * s.length))
            Pantalla.imprimirAutoConSombra(s, x,
                Math.max(Valores.FLOTANTE_Y_MIN, introY(k, rayoMs(j)) - 4 - subida), Graficos.BLANCO)
            if (j == 2 || j == 5) {
                Pantalla.imprimirAutoConSombra(TEXTOS_GRADO_INTRO[j == 2 ? 1 : 2],
                    Valores.TUT_SUMA_X + 18, cima - 10 - subida, Graficos.AMARILLO)
            }
        }
    }

    // ------------------------------------------------------------------ escena 6: cinco sectores (51 a 58 s)
    const CODIGOS = ["S1", "S2", "S3", "S4", "S5"]

    function escena6(t: number, local: number): void {
        cambiarPaleta(0)
        rellenar(Graficos.CAMPO)
        if (local >= 5000) {   // negro; el cursor parpadea dos veces con los pitidos
            if ((local >= 5400 && local < 5600) || (local >= 6200 && local < 6400)) {
                screen.print("> _", 8, 56, Graficos.ACENTO, image.font8)
            }
            return
        }
        // silueta del firewall desde los 2,0 s: entra deslizándose y después baja 2 px/s
        if (local >= 2000) {
            const y = local < 2600
                ? Animacion.mezclar(-2, 20, Animacion.suaveFinal(Animacion.avance(local, 2000, 2600)))
                : 20 + Math.idiv(2 * (local - 2600), 1000)
            Graficos.dibujarLlamas(3, 154, y - Valores.LLAMAS_DY)
            for (let i = 0; i < 6; i++) Graficos.dibujarBloque(3 + 26 * i, y, Paquete.Ninguno, 0, 0, false, false)
        }
        // autopista de datos: una línea y un punto de luz que corre a 30 px/s (se dibuja antes que las casillas: solo
        // se ve en los huecos y nunca pasa por encima de las letras); las cinco casillas se encienden una tras otra
        screen.fillRect(8, 56, 144, 2, Graficos.LINEAS)
        screen.fillRect(8 + Math.idiv(30 * local, 1000), 56, 6, 2, Graficos.BLANCO)
        for (let i = 0; i < 5; i++) {
            const x = 8 + 30 * i, encendida = local >= 500 + 1000 * i
            screen.fillRect(x, 50, 24, 14, encendida ? Graficos.ACENTO : Graficos.ACENTO_OSCURO)
            screen.drawRect(x, 50, 24, 14,
                encendida ? (local < 800 + 1000 * i ? Graficos.AMARILLO : Graficos.BRILLO_NUCLEO) : Graficos.MARCO)
            screen.print(CODIGOS[i], x + 6, 53, encendida ? Graficos.TINTA : Graficos.BLANCO, image.font8)
        }
        Graficos.dibujarLineaNucleo(Valores.INTRO_LINEA_NUCLEO_Y, false, t % 1000)
    }

    // ------------------------------------------------------------------ título
    // empieza la tarjeta del título (antes del remate): una partida FondoTitulo para la consola
    export function empezarTitulo(): void { Juego.iniciar(ModoJuego.FondoTitulo, 0, Valores.TITULO_SEMILLA) }

    let lineaClave = -1, lineaTexto = ""

    // lluvia (12 columnas, 30 px/s, semilla 42), consola y núcleo (Juego.dibujarFondoTitulo), recuadro (24,6)-(136,42),
    // rótulo en y 8, banda de tinta y 52-104 detrás del menú, línea de sector y oleada en y 108 (guardada)
    export function dibujarTitulo(tt: number, menuVisible: boolean): void {
        // con Valores.AHORRO >= 2, la mitad de las columnas
        Graficos.dibujarLluvia(
            Valores.AHORRO >= 2 ? Valores.LLUVIA_COLUMNAS >> 1 : Valores.LLUVIA_COLUMNAS,
            Valores.LLUVIA_VEL, tt, Graficos.ACENTO, Graficos.LINEAS,
            Valores.TITULO_SEMILLA, 0, Valores.LINEA_NUCLEO_Y)
        Juego.dibujarFondoTitulo(tt)
        Pantalla.dibujarRecuadro(Valores.TITULO_X0, Valores.TITULO_Y0,
            Valores.TITULO_X1, Valores.TITULO_Y1)
        Flujo.dibujarRotulo(tt, Valores.TITULO_ROTULO_Y, Graficos.BLANCO, Graficos.TINTA, Graficos.AMARILLO,
            Valores.TITULO_X0, Valores.TITULO_X1) // centrado en el recuadro, como mucho 9 letras por línea
        if (!menuVisible) return
        // La banda y 52-104 y la franja y 105-116 (las dos incluidas) como UN solo rectángulo de tinta: separadas, la
        // fila 104 dejaría ver la consola; llega hasta y 116 porque, si no, la fila de abajo del anillo exterior del
        // núcleo se vería como una raya verde. Desde y 42 (RECORD_Y0) no hay lluvia detrás de la línea de récord de la
        // plantilla, que está en y 45.
        screen.fillRect(0, Valores.RECORD_Y0, 160,
            Valores.TITULO_FRANJA_Y1 + 1 - Valores.RECORD_Y0, Graficos.TINTA)
        const clave = Progreso.desbloqueado() * 100000 + Progreso.mejorOleada()
        if (clave != lineaClave) { lineaClave = clave; lineaTexto = Panel.lineaTitulo() }
        // alineada a la derecha
        Pantalla.imprimirAuto(lineaTexto, Valores.TITULO_LINEA_DERECHA - lineaTexto.length * Nucleo.ANCHO_LETRA,
            Valores.TITULO_LINEA_Y, Graficos.APAGADO)
    }
}
