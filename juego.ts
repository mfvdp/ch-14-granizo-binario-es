// Una partida encima de las Reglas, con imagen y sonido. Aquí están las fases con sus tiempos, el ciclo fijo de 10 ms,
// los sucesos de las Reglas convertidos en sonidos (Efectos), carteles y textos flotantes (Pantalla), las chispas, el
// rayo, el congelado (la partida se para un momento), el temblor, los anillos del PEM, las pistas de la primera vez
// (bits de pistas + 1,5 s más despacio), el dibujo del campo, del firewall, de los paquetes y de la consola con
// Graficos, los mundos del tutorial y el fondo del título.
//
// Lo que main.ts usa: iniciar, actualizar, dibujar, vista, resultado, detener y objetosPrueba. actualizar devuelve
// Suceso.Fin mientras la fase es Fin (terminó NucleoPerdido o Final); entonces main.ts llama a
// Flujo.terminarPartida con resultado().
//
// Normas de este archivo: cada reloj es una suma de ciclos de 10 ms (nunca de imágenes); los botones pulsados en una
// imagen van al primer ciclo (pendientes); A solo lanza un rayo en las fases Oleada y Firewall y si no está congelada
// (en otro momento y con el puerto cerrado se pierde, no se guarda); las flechas y B siempre llegan a las Reglas (los
// bits se pueden cambiar también con el puerto cerrado, mientras está congelada, al perder el núcleo y en las
// tarjetas); los aciertos normales no la congelan; congelada y al perder el núcleo las Reglas se quedan quietas
// (avanzarCiclo con 0 ms: solo cambian los bits); el temblor solo mueve el campo (nunca el panel ni la consola); ningún
// destello de pantalla completa; los textos solo se montan cuando cambia un valor; el juego solo escribe en la memoria
// con Progreso.guardarSector; los campos que cambian durante la partida también se pueden guardar si la
// partida se interrumpe.

namespace Juego {
    export enum Suceso { Nada, Fin }

    // para el Panel (un solo objeto que se reutiliza, sin reservar memoria): tiempoMs = reloj de la partida (se para en
    // la pausa), enFirewall = la partida terminó en un firewall, puntosSector = puntos de este sector
    export class Vista {
        fase: number; sector: number; oleada: number
        oleadaSinFin: number; puntos: number; combo: number; grado: number
        ventanaPct: number; patron: number; nibble: number
        ochoBits: boolean; anillos: number; bloques: number; bloquesEnteros: number
        camaraLentaMs: number; autobitMs: number; cerrado: boolean; extra: number; modo: number
        tiempoMs: number; enFirewall: boolean; puntosSector: number
        constructor() {
            this.fase = 0; this.sector = 1; this.oleada = 1
            this.oleadaSinFin = 0; this.puntos = 0; this.combo = 0; this.grado = 0
            this.ventanaPct = 0; this.patron = 0; this.nibble = 0
            this.ochoBits = false; this.anillos = 3; this.bloques = 0; this.bloquesEnteros = 0
            this.camaraLentaMs = 0; this.autobitMs = 0; this.cerrado = false; this.extra = 1; this.modo = 0
            this.tiempoMs = 0; this.enFirewall = false; this.puntosSector = 0
        }
    }

    // ganchos del tutorial: los pone TutorialJuego y se llaman con los sucesos de una partida del tutorial. alAcertar
    // recibe los cambios desde que se (re)montó el paso (los cambios durante la pausa de «¡Genial!»
    // no cuentan, paso 4).
    export let alAcertar: (i: number, cambios: number) => void = undefined
    export let alFallar: () => void = undefined
    export let alImpacto: () => void = undefined
    export let alCambiarBit: (patron: number) => void = undefined

    const CICLO = Nucleo.CICLO_MS
    const FLECHAS = Botones.L | Botones.R | Botones.U | Botones.D
    const TEXTOS_GRADO = ["x1", "x2", "x3", "x4", "x5"]
    const CLAVES_PISTA = ["HINT_HEX", "HINT_MIRROR", "HINT_DOUBLE", "HINT_XOR", "HINT_8BIT", "HINT_SPLIT",
        "HINT_EMP", "HINT_OVER", "HINT_AUTO", "HINT_BOSS", "HINT_JAM", "HINT_LEAK"]
    // 16 direcciones, coseno x 100 como int8 (seno = índice + 12, módulo 16)
    const DIRECCIONES = hex`645c472600dab9a49ca4b9da0026475c`
    // paso 6 del tutorial: valores y carriles de los seis paquetes
    const TUT_VALORES = hex`090b0307050d`
    const TUT_CARRILES = hex`020401030500`
    // tutorial: los flotantes se quedan debajo de la franja de texto de la plantilla (y 0 a 22)
    const TUT_FLOTANTE_Y = 24
    // «¡PERFECTO!» encima del cartel de la oleada limpia (y 44 a 60), que taparía la y 50
    const PERFECTO_Y = 34
    // un cartel normal que pusimos en la cola puede verse todavía este tiempo
    const CARTEL_RESTO_MS = Nucleo.CARTEL_MS + 100

    const v = new Vista()
    let modo = ModoJuego.FondoTitulo
    let enMarcha = false
    let sector = 1, oleada = 1, oleadaSinFin = 0, extra = 1, puntosAntes = 0, enFirewall = false
    // recuadroAlarma: núcleo perdido, recuadro con el Calliope Hacker encima del campo
    let fase = Fase.CuentaAtras, faseMs = 0, recuadroAlarma = false
    let acum = 0, pendientes = 0, huboBotones = false, cicloN = 0, partidaMs = 0
    // efectos (todos en ms, contados en ciclos de 10 ms)
    let congelado = 0, pistaLenta = 0, rayoMs = 0, rayoX = 0
    let rayoY = 0, destelloMs = 0, pemMs = 0, impactoMs = 0, impactoX = 0
    // texto del último flotante de puntos; borde derecho del bloque o paquete acertado en este ciclo
    let textoFlotante = "", flotanteBloqueX = -1, aciertoX = -1, aciertoY = 0
    let temblorMs = 0, temblorTotalMs = 1, temblorAmp = 0,
        flotanteMs = 0, finCartelMs = 0, perfectoMs = 0, muroY = 0
    let tutQuedan = 0, tutMs = 0, tutCambiosBase = 0
    // chispas (ch = chispa): posición en 1/1000 px, velocidad en 1/1000 px por ciclo, vida en ms, color, delante =
    // encima de la consola
    const chX: number[] = [], chY: number[] = [], chVX: number[] = []
    const chVY: number[] = [], chVida: number[] = [], chColor: number[] = []
    const chDelante: boolean[] = []
    // textos flotantes «+20» y «+25 BIT»: se montan una vez por valor, 24 entradas que se van turnando
    const clavesPuntos: number[] = [], textosPuntos: string[] = []
    let turno = 0

    function ponerFase(p: number): void {
        fase = p; faseMs = 0
        if (Valores.REGISTRO_REGLAS) console.log("S" + cicloN + " P" + p)
    }

    function carrilX(l: number): number { return Valores.PAQUETE_X0 + Valores.ANCHO_CARRIL * l }
    function enTutorial(): boolean { return modo == ModoJuego.Tutorial }
    function subidaTut(): number { return enTutorial() ? Valores.TUT_SUBIDA : 0 }

    // Sectores: sector 1 a 5; SinFin: sector = 0; Tutorial; FondoTitulo: fondo del título (sin partida
    // y sin actualizar)
    export function iniciar(m: ModoJuego, s: number, semilla: number): void {
        modo = m; acum = 0; pendientes = 0; huboBotones = false
        cicloN = 0; partidaMs = 0; enFirewall = false; recuadroAlarma = false
        sector = Math.max(1, Math.min(Valores.SECTORES_TOTAL, s)); oleada = 1; oleadaSinFin = 0; puntosAntes = 0
        borrarEfectos()
        Reglas.iniciarPartida(m, m == ModoJuego.SinFin ? 0 : sector, semilla)
        Reglas.borrarSucesos()
        enMarcha = m != ModoJuego.FondoTitulo
        if (m == ModoJuego.Tutorial) {
            Reglas.ponerGeometria(Valores.TUT_IMPACTO_Y, Valores.TUT_AVISO_Y)
            Reglas.ponerVisibleY(Valores.TUT_VISIBLE_Y) // escondido debajo de la franja de texto = no es objetivo
            Reglas.ponerGuion(true)
            Graficos.ponerPaletaSector(1)
            ponerFase(Fase.Oleada)
            return
        }
        // la paleta de la partida se pone aquí: el Flujo llama a aspecto(Jugando) antes de alIniciarJuego
        if (m == ModoJuego.SinFin) {
            sector = 0; oleadaSinFin = 1; extra = Valores.EXTRA_SIN_FIN_BASE + 1
            Graficos.ponerPaletaSector(Valores.SECTORES_TOTAL)
        } else if (m == ModoJuego.Sectores) {
            extra = sector
            if (Valores.PRUEBA_OLEADA > 0) oleada = Math.min(Valores.OLEADAS_POR_SECTOR, Valores.PRUEBA_OLEADA)
            Graficos.ponerPaletaSector(sector)
            Progreso.ponerPaletaTitulo(sector)
        }
        if (enMarcha) empezarCuenta()
    }

    function borrarEfectos(): void {
        congelado = 0; pistaLenta = 0; rayoMs = 0; destelloMs = 0
        pemMs = 0; impactoMs = 0; temblorMs = 0; flotanteMs = 0; finCartelMs = 0
        perfectoMs = 0; tutQuedan = 0; tutCambiosBase = 0
        for (let k = 0; k < Valores.MAX_CHISPAS; k++) {
            chX[k] = 0; chY[k] = 0; chVX[k] = 0; chVY[k] = 0; chVida[k] = 0; chColor[k] = 0; chDelante[k] = false
        }
    }

    function empezarCuenta(): void {
        ponerFase(Fase.CuentaAtras)
        puntosAntes = Reglas.puntos()
        Pantalla.mostrarCartel(modo == ModoJuego.SinFin ? "ENDLESS_IN" : claveRellena("#S", "SECTOR_N", sector),
            Pantalla.CARTEL_PRIORIDAD)
        Sonido.tocar(Efectos.CUENTA_ATRAS)
    }

    // Cartel con número (SECTOR_N, WAVE_CLEAN) como fila propia del catálogo, con el mismo formato, bajo la clave id:
    // la plantilla busca el texto de un cartel por su clave cuando lo dibuja. Devuelve id.
    function claveRellena(id: string, clave: string, valor: number): string {
        const linea = TextosJuego.catalogo[clave], a = "" + valor
        let texto = "", desde = 0
        while (true) {
            const p = linea.indexOf("{0}", desde)
            if (p < 0) break
            texto += linea.substr(desde, p - desde) + a
            desde = p + 3
        }
        TextosJuego.catalogo[id] = texto + linea.substr(desde, linea.length - desde)
        return id
    }

    export function detener(): void {
        enMarcha = false; Reglas.vaciarCampo(); Reglas.ponerGuion(false); borrarEfectos()
    }

    // ciclo fijo de 10 ms: lo pulsado en la imagen va al primer ciclo; si no hay ningún ciclo, espera
    export function actualizar(dt: number, i: Botones.EstadoBotones): Suceso {
        if (!enMarcha) return Suceso.Nada
        if (i.pulsados) huboBotones = true
        pendientes |= i.pulsados
        acum += dt
        let n = 0
        while (acum >= CICLO && n < Nucleo.MAX_CICLOS_POR_IMAGEN) {
            hacerCiclo(); acum -= CICLO; n++
        }
        // el resto se tira (tiempo de imagen limitado)
        if (acum >= CICLO) acum = 0
        return fase == Fase.Fin ? Suceso.Fin : Suceso.Nada
    }

    function hacerCiclo(): void {
        const pulsados = pendientes
        pendientes = 0
        cicloN++; partidaMs += CICLO; faseMs += CICLO
        avanzarEfectos()
        if (fase == Fase.Fin) return
        const enJuego = fase == Fase.Oleada || fase == Fase.Firewall
        // Congelado y núcleo perdido: las Reglas se quedan quietas (0 ms: relojes, bajada, apariciones), solo
        // reaccionan los bits. Si no, el ritmo en tanto por ciento: entrada del firewall 0, pista 30, cámara lenta 50
        // (las dos se multiplican). El reloj de la pista corre junto con su cartel (1500 ms) y solo se para con el
        // congelado, así nunca llega a la oleada siguiente.
        const quieto = congelado > 0 || fase == Fase.NucleoPerdido
        let ritmo = 100
        if (quieto || fase == Fase.FirewallEntra) ritmo = 0
        else {
            if (pistaLenta > 0) ritmo = Valores.PISTA_LENTA_PCT
            if (Reglas.camaraLentaMs() > 0) ritmo = Math.idiv(ritmo * Valores.CAMARA_LENTA_PCT, 100)
        }
        if (!quieto && pistaLenta > 0) {
            pistaLenta -= CICLO
            if (Valores.REGISTRO_REGLAS && pistaLenta <= 0) console.log("S" + cicloN + " H-")
        }
        const aValida = enJuego && congelado == 0
        if (congelado > 0) congelado -= CICLO
        if (Reglas.firewallActivo()) muroY = Reglas.firewallY()
        Reglas.avanzarCiclo(quieto ? 0 : CICLO, aValida ? pulsados : pulsados & ~Botones.A, ritmo)
        leerSucesos(pulsados)
        if (tutQuedan > 0) seguirOleadaTutorial()
        switch (fase) {
            case Fase.CuentaAtras:
                if (faseMs >= Valores.CUENTA_ATRAS_MS) {
                    if (modo == ModoJuego.Sectores && Valores.PRUEBA_OLEADA >= 7) entrarFirewall()
                    else iniciarOleada()
                }
                break
            case Fase.OleadaHecha:
                if (faseMs >= Valores.OLEADA_HECHA_MS) {
                    if (modo == ModoJuego.SinFin) {
                        if ((oleadaSinFin % Valores.SIN_FIN_FIREWALL_CADA) == 0) entrarFirewall()
                        else { oleadaSinFin++; extra = Valores.EXTRA_SIN_FIN_BASE + oleadaSinFin; iniciarOleada() }
                    } else if (oleada >= Valores.OLEADAS_POR_SECTOR) entrarFirewall()
                    else { oleada++; iniciarOleada() }
                }
                break
            case Fase.FirewallEntra:
                if (faseMs >= Valores.FIREWALL_ENTRA_MS) {
                    ponerFase(Fase.Firewall)
                    // primer firewall: el cartel junto con la bajada lenta del muro
                    mostrarPista(Valores.BP_FIREWALL)
                }
                break
            case Fase.FirewallRoto:
                if (faseMs >= Valores.FIREWALL_ROTO_MS) {
                    if (modo == ModoJuego.SinFin) {
                        oleadaSinFin++; extra = Valores.EXTRA_SIN_FIN_BASE + oleadaSinFin; empezarCuenta()
                    } else if (sector >= Valores.SECTORES_TOTAL) {
                        Progreso.guardarSector(sector)                        // una escritura por sector
                        extra = Valores.EXTRA_SECTORES_HECHOS
                        Pantalla.vaciar() // ningún cartel sobre la tarjeta
                        ponerFase(Fase.Final)
                        Graficos.ponerPaletaTarjeta(sector) // colores de la figura en la tarjeta
                        Sonido.tocar(Efectos.FINAL)
                    } else {
                        Progreso.guardarSector(sector)
                        Pantalla.vaciar() // ningún cartel sobre la tarjeta
                        ponerFase(Fase.SectorSeguro)
                        Graficos.ponerPaletaTarjeta(sector + 1) // paleta del sector siguiente en la tarjeta
                                                    // con los colores de la figura
                        Sonido.tocar(Efectos.SECTOR_SEGURO)
                    }
                }
                break
            case Fase.SectorSeguro:
                if (faseMs >= Valores.SECTOR_SEGURO_MS
                    || (faseMs >= Valores.TARJETA_SALTAR_MS && (pulsados & Botones.A))) {
                    sector++; oleada = 1; extra = sector
                    Graficos.ponerPaletaSector(sector) // una vez por sector, también tras una pausa en la tarjeta
                    empezarCuenta()
                }
                break
            case Fase.Final:
                if (faseMs >= Valores.FINAL_MS
                    || (faseMs >= Valores.FINAL_SALTAR_MS && (pulsados & (Botones.A | Botones.B)))) {
                    ponerFase(Fase.Fin)
                }
                break
            case Fase.NucleoPerdido:
                // recuadro encima del campo: ahora puede cambiar la paleta
                if (!recuadroAlarma && faseMs >= Valores.PERDIDO_FIGURA_MS) {
                    recuadroAlarma = true
                    Graficos.ponerPaletaTarjeta(sector > 0 ? sector : Valores.SECTORES_TOTAL)
                }
                if (faseMs >= Valores.NUCLEO_PERDIDO_MS) ponerFase(Fase.Fin)
                break
        }
    }

    function iniciarOleada(): void {
        if (modo == ModoJuego.SinFin) Reglas.iniciarOleadaSinFin(oleadaSinFin)
        else {
            Reglas.iniciarOleada(sector, oleada)
            if (oleada > Progreso.mejorOleadaSector(sector)) Progreso.ponerMejorOleadaSector(sector, oleada)
        }
        ponerFase(Fase.Oleada)
    }

    // el firewall entra deslizándose desde y -14 mientras el muro de las Reglas espera en y 10 (ritmo 0); la pista
    // HINT_BOSS llega en la fase Firewall
    function entrarFirewall(): void {
        ponerFase(Fase.FirewallEntra)
        if (modo == ModoJuego.Sectores) Progreso.ponerMejorOleadaSector(sector, Valores.SEL_OLEADA_FW)
        Reglas.iniciarFirewall(modo == ModoJuego.SinFin
            ? Math.idiv(oleadaSinFin, Valores.SIN_FIN_FIREWALL_CADA) : sector, 1)
        muroY = Reglas.firewallY()
        if (Pantalla.mostrarCartel("BOSS_IN", Pantalla.CARTEL_PRIORIDAD)) finCartelMs = CARTEL_RESTO_MS
        Sonido.tocar(Efectos.FIREWALL_ENTRA)
    }

    function entradaY(): number {
        return Animacion.mezclar(Valores.FIREWALL_ENTRA_Y, Valores.FIREWALL_Y0,
            Animacion.suaveFinal(Animacion.avance(faseMs, 0, Valores.FIREWALL_ENTRA_MS)))
    }

    // Primera vez: una vez por bit de la memoria, cartel + 1,5 s más despacio; nunca en el tutorial. Un cartel nuestro
    // que se está acabando (WAVE_CLEAN, BOSS_IN al final) no debe volver a salir después de la pista.
    function mostrarPista(bit: number): void {
        if (enTutorial() || Progreso.pistaVista(bit)) return
        Progreso.marcarPista(bit)
        if (finCartelMs > 0 && Pantalla.cantidadCarteles() <= 1) Pantalla.vaciar()
        finCartelMs = 0
        Pantalla.mostrarCartel(CLAVES_PISTA[bit], Pantalla.CARTEL_INTERRUMPIR)
        // FALLO e IMPACTO se siguen oyendo
        if (bit != Valores.BP_CIERRE && bit != Valores.BP_IMPACTO) Sonido.tocar(Efectos.PISTA)
        pistaLenta = Valores.PISTA_LENTA_MS
        if (Valores.REGISTRO_REGLAS) console.log("S" + cicloN + " H" + bit)
    }

    // ---- Efectos ----

    function temblar(d: number[]): void {
        if (temblorMs > 0 && d[1] < temblorAmp) return
        temblorMs = d[0]; temblorTotalMs = d[0]; temblorAmp = d[1]
    }

    function ponerRayo(x: number, y: number): void { rayoMs = Valores.RAYO_MS; rayoX = x; rayoY = y }

    // flotante de puntos en un paquete: x dentro del campo; y tan abajo que, tras subir 10 px, acaba en y 12 (en el
    // tutorial, debajo de la franja de texto de la plantilla): un flotante nunca sube hasta la franja de arriba ni
    // hasta la franja de texto
    function ponerFlotante(s: string, cx: number, y: number): void {
        const w = s.length * Nucleo.ANCHO_LETRA
        Pantalla.mostrarFlotante(s,
            Math.max(Valores.FLOTANTE_X_MIN, Math.min(Valores.FLOTANTE_X_MAX - w, cx - (w >> 1))),
            Math.max((enTutorial() ? TUT_FLOTANTE_Y : Valores.FLOTANTE_Y_MIN) + Nucleo.FLOTANTE_SUBIDA, y))
        flotanteMs = Nucleo.FLOTANTE_MS
    }

    function textoPuntos(pts: number, bit: boolean): string {
        const clave = bit ? -pts : pts
        for (let k = 0; k < clavesPuntos.length; k++) if (clavesPuntos[k] == clave) return textosPuntos[k]
        const s = bit ? "+" + pts + " BIT" : "+" + pts
        if (clavesPuntos.length < 24) {
            clavesPuntos.push(clave); textosPuntos.push(s)
        } else {
            clavesPuntos[turno] = clave; textosPuntos[turno] = s
            turno = (turno + 1) % 24
        }
        return s
    }

    // n chispas en (x, y) px; dispersion = desfase en x al azar de 0 a dispersion; haciaArriba = solo
    // direcciones hacia arriba
    function lanzarChispas(x: number, y: number, n: number, ms: number, c1: number, c2: number, dispersion: number,
        haciaArriba: boolean, delante: boolean): void {
        const max = Valores.AHORRO >= 1 ? 12 : Valores.MAX_CHISPAS              // AHORRO 1: como mucho 12 chispas
        for (let j = 0; j < n; j++) {
            let k = 0
            for (let q = 1; q < max; q++) if (chVida[q] < chVida[k]) k = q      // hueco libre o la chispa más vieja
            const d = haciaArriba ? randint(9, 15) : randint(0, 15)
            const sp = randint(Valores.CH_VEL_MIN, Valores.CH_VEL_MAX)
            chX[k] = (x + (dispersion > 0 ? randint(0, dispersion) : 0)) * 1000; chY[k] = y * 1000
            chVX[k] = Math.idiv(sp * DIRECCIONES.getNumber(NumberFormat.Int8LE, d), 10)
            chVY[k] = Math.idiv(sp * DIRECCIONES.getNumber(NumberFormat.Int8LE, (d + 12) & 15), 10)
            chVida[k] = ms; chColor[k] = (j & 1) ? c2 : c1; chDelante[k] = delante
        }
    }

    // un ciclo de 10 ms de cada reloj de los efectos (los efectos siguen también con el congelado)
    function avanzarEfectos(): void {
        for (let k = 0; k < Valores.MAX_CHISPAS; k++) {
            if (chVida[k] <= 0) continue
            chVida[k] -= CICLO
            chX[k] += chVX[k]; chY[k] += chVY[k]
            chVY[k] += Math.idiv(Valores.CH_GRAVEDAD, 10) // 120 px/s² = 12/1000 px por ciclo, en cada ciclo
        }
        if (rayoMs > 0) rayoMs -= CICLO
        if (destelloMs > 0) destelloMs -= CICLO
        if (pemMs > 0) pemMs -= CICLO
        if (impactoMs > 0) impactoMs -= CICLO
        if (temblorMs > 0) temblorMs -= CICLO
        if (flotanteMs > 0) flotanteMs -= CICLO
        if (finCartelMs > 0) finCartelMs -= CICLO
        if (perfectoMs > 0) {
            perfectoMs -= CICLO
            if (perfectoMs <= 0) {
                const s = Textos.texto("PERFECT")
                Pantalla.mostrarFlotante(s, Pantalla.centroX(s), PERFECTO_Y)
                flotanteMs = Nucleo.FLOTANTE_MS
                Sonido.tocar(Efectos.PERFECTO)
            }
        }
    }

    // sucesos de las Reglas -> sonidos, carteles, flotantes, chispas, ganchos del tutorial; pulsados =
    // botones del ciclo
    function leerSucesos(pulsados: number): void {
        const n = Reglas.cantidadSucesos()
        let ascenso = 0
        const t = enTutorial(), lineaY = Valores.LINEA_NUCLEO_Y - subidaTut()
        for (let k = 0; k < n; k++) {
            const codigo = Reglas.leerSuceso(k, 0), a = Reglas.leerSuceso(k, 1),
                b = Reglas.leerSuceso(k, 2), c = Reglas.leerSuceso(k, 3)
            if (Valores.REGISTRO_REGLAS) console.log("S" + cicloN + " E" + codigo + " " + a + " " + b + " " + c)
            if (codigo == Reglas.SUC_ACIERTO) {
                const x = carrilX(Reglas.paqueteCarril(a)) + 11, y = Reglas.paqueteY(a)
                ponerRayo(x, y + 6)
                lanzarChispas(x, y + 6, Valores.CH_ACIERTO, Valores.CH_ACIERTO_MS,
                    Graficos.BORDE_PAQUETE, Graficos.BLANCO, 0, false, false)
                // tutorial: cambios desde que se cargó el paso; flotante sin multiplicador («+25 BIT», paso 4)
                const fl = t ? Math.max(0, c - tutCambiosBase) : c
                if (t) tutCambiosBase = 0
                if (fl == 1) Sonido.tocar(Efectos.BONO)
                else Efectos.sonarAcierto(Reglas.grado() + 1)
                textoFlotante = textoPuntos(t ? Valores.PUNTOS_N + (fl == 1 ? Valores.BONO_BIT : 0) : b, fl == 1)
                // acierto en una sonda junto al muro: el flotante empieza debajo del muro y nunca sube por encima de la
                // cifra de un bloque
                const py = Reglas.firewallActivo()
                    ? Math.max(y, muroY + Valores.ALTO_BLOQUE + Nucleo.FLOTANTE_SUBIDA) : y
                ponerFlotante(textoFlotante, x, py)
                aciertoX = x; aciertoY = py
                if (!t) Progreso.sumarPaquetes(1)
                if (alAcertar) alAcertar(a, fl)
            } else if (codigo == Reglas.SUC_FALLO) {
                Sonido.tocar(Efectos.FALLO)
                if (alFallar) alFallar()
            } else if (codigo == Reglas.SUC_IMPACTO) {
                Sonido.tocar(Efectos.IMPACTO)
                destelloMs = Valores.IMPACTO_EFECTO_MS
                if (a >= 0) {
                    impactoX = carrilX(Reglas.paqueteCarril(a)); impactoMs = Valores.IMPACTO_HUNDIR_MS
                    lanzarChispas(impactoX + 2, lineaY - 1, Valores.CH_IMPACTO,
                        Valores.CH_IMPACTO_MS, Graficos.PELIGRO, Graficos.PELIGRO, 18, true, false)
                    temblar(Valores.TEMBLOR_IMPACTO)
                }
                if (alImpacto) alImpacto()
            } else if (codigo == Reglas.SUC_BIT) {
                if ((pulsados & Botones.B) && !Reglas.ochoBits()) Sonido.tocar(Efectos.BORRAR)
                // los cambios del autobit no suenan
                else if (pulsados & FLECHAS) Sonido.tocar(b ? Efectos.BIT_ENCENDIDO : Efectos.BIT_APAGADO)
                if (alCambiarBit) alCambiarBit(c)
            } else if (codigo == Reglas.SUC_NIBBLE) Sonido.tocar(Efectos.NIBBLE)
            else if (codigo == Reglas.SUC_AVISO) Sonido.tocar(Efectos.AVISO)
            else if (codigo == Reglas.SUC_RECHAZO) Sonido.tocar(Efectos.RECHAZO)
            else if (codigo == Reglas.SUC_FIN_POTENCIADOR) Sonido.tocar(Efectos.FIN_POTENCIADOR)
            else if (codigo == Reglas.SUC_GRADO) ascenso = a
            else if (codigo == Reglas.SUC_SPLIT) {
                Sonido.tocar(Efectos.SPLIT)
                const sx = carrilX(Reglas.paqueteCarril(a)) + 11, sy = Reglas.paqueteY(a)
                lanzarChispas(sx, sy + 6, Valores.CH_SPLIT, Valores.CH_ACIERTO_MS,
                    Graficos.AMARILLO, Graficos.AMARILLO, 0, false, false)
                // Los hijos aparecen al lado del split, a su altura: los puntos 12 px por encima, o debajo de los hijos
                // si el límite de la franja de arriba empujara el flotante encima de ellos.
                ponerFlotante(textoFlotante, sx,
                    sy - Valores.FLOTANTE_SPLIT_DY >= Valores.FLOTANTE_Y_MIN + Nucleo.FLOTANTE_SUBIDA
                        ? sy - Valores.FLOTANTE_SPLIT_DY : sy + Valores.ALTO_PAQUETE + Nucleo.FLOTANTE_SUBIDA)
            } else if (codigo == Reglas.SUC_POTENCIADOR) {
                if (a == Paquete.Pem) {
                    Sonido.tocar(Efectos.PEM)
                    pemMs = Valores.ANILLO_PEM_MS
                    temblar(Valores.TEMBLOR_PEM)
                    for (let i = 0; i < Valores.CUPO_PAQUETES; i++) {
                        if ((c >> i) & 1) {
                            lanzarChispas(carrilX(Reglas.paqueteCarril(i)) + 11,
                                Reglas.paqueteY(i) + 6, 2, Valores.CH_ACIERTO_MS,
                                Graficos.BORDE_PAQUETE, Graficos.BLANCO, 0, false, false)
                        }
                    }
                } else Sonido.tocar(a == Paquete.CamaraLenta ? Efectos.CAMARA_LENTA : Efectos.AUTOBIT)
            } else if (codigo == Reglas.SUC_POTENCIADOR_PERDIDO) {
                lanzarChispas(carrilX(Reglas.paqueteCarril(a)) + 2, lineaY - 1, 4,
                    Valores.CH_ACIERTO_MS, Graficos.BIT_ENCENDIDO, Graficos.BIT_ENCENDIDO, 18, true, false)
            } else if (codigo == Reglas.SUC_BLOQUE) {
                const x = bloqueX(a) + 12
                ponerRayo(x, muroY + 6)
                lanzarChispas(x, muroY + 6, Valores.CH_BLOQUE, Valores.CH_BLOQUE_MS, Graficos.ACENTO, Graficos.ACENTO,
                    0, false, false)
                // Encima del muro y alineado a la derecha del bloque acertado: el texto solo tapa bloques que ya no
                // están (caen de izquierda a derecha), nunca una cifra de un bloque entero.
                flotanteBloqueX = bloqueX(a) + Valores.ANCHO_BLOQUE
                ponerFlotanteBloque(textoPuntos(b, c == 1))
                congelado = Valores.CONGELAR_FIREWALL_MS
                Sonido.tocar(Efectos.BLOQUE)
            } else if (codigo == Reglas.SUC_CAPA) {
                Pantalla.mostrarCartel("BOSS_LAYER", Pantalla.CARTEL_PRIORIDAD)
                Sonido.tocar(Efectos.CAPA)
            } else if (codigo == Reglas.SUC_IMPACTO_FIREWALL) {
                temblar(Valores.TEMBLOR_IMPACTO_FIREWALL)
                lanzarChispas(bloqueX(0), lineaY - 1, Valores.CH_IMPACTO,
                    Valores.CH_IMPACTO_MS, Graficos.PELIGRO, Graficos.PELIGRO,
                    26 * Reglas.bloquesFirewall() - 2, true, false)
            } else if (codigo == Reglas.SUC_FIREWALL_ROTO && !t) {
                ponerFase(Fase.FirewallRoto)
                Pantalla.vaciar() // los carteles que esperan nunca llegan a la tarjeta
                finCartelMs = 0
                Pantalla.mostrarCartel("BOSS_DOWN", Pantalla.CARTEL_PRIORIDAD)
                Sonido.tocar(Efectos.FIREWALL_ROTO)
                temblar(Valores.TEMBLOR_FIREWALL_ROTO)
                lanzarChispas(bloqueX(0), muroY + 6, Valores.CH_FIREWALL_ROTO,
                    Valores.CH_FIREWALL_ROTO_MS, Graficos.ACENTO, Graficos.AMARILLO,
                    26 * Reglas.bloquesFirewall() - 2, false, false)
                ponerFlotante(textoPuntos(a + b, false), 80, muroY)
            } else if (codigo == Reglas.SUC_OLEADA_HECHA && !t && fase == Fase.Oleada) {
                ponerFase(Fase.OleadaHecha)
                if (a == 0) {   // ningún impacto: «¡LIMPIO! +n» (y «¡PERFECTO!» 300 ms después)
                    const pb = b == 0
                        ? (modo == ModoJuego.SinFin ? Valores.SIN_FIN_PERFECTO : Valores.PERFECTO_POR_SECTOR * sector)
                        : 0
                    if (Pantalla.mostrarCartel(claveRellena("#W", "WAVE_CLEAN", c - pb))) finCartelMs = CARTEL_RESTO_MS
                    Sonido.tocar(Efectos.OLEADA_LIMPIA)
                    if (b == 0) perfectoMs = Valores.PERFECTO_RETRASO_MS
                }
            } else if (codigo == Reglas.SUC_NUCLEO_PERDIDO && !t) {
                enFirewall = fase == Fase.FirewallEntra || fase == Fase.Firewall
                ponerFase(Fase.NucleoPerdido)
                Pantalla.vaciar()
                Pantalla.mostrarCartel("GO_CORE", Pantalla.CARTEL_INTERRUMPIR)
                Sonido.tocar(Efectos.NUCLEO_PERDIDO)
                congelado = Valores.CONGELAR_NUCLEO_PERDIDO_MS
                temblar(Valores.TEMBLOR_NUCLEO_PERDIDO)
                lanzarChispas(Valores.NUCLEO_CX, Valores.NUCLEO_CY - subidaTut(),
                    Valores.CH_NUCLEO, Valores.CH_NUCLEO_MS, Graficos.PELIGRO, Graficos.PELIGRO, 0, false, true)
            } else if (codigo == Reglas.SUC_PRIMERA) mostrarPista(a)
        }
        Reglas.borrarSucesos()
        if (ascenso > 0) {  // «x2» a «x5» gana al flotante de puntos
            // firewall: en lugar del flotante de puntos del acierto (bloque o sonda), nunca encima de la cifra de
            // un bloque entero
            if (flotanteBloqueX >= 0) ponerFlotanteBloque(TEXTOS_GRADO[ascenso])
            else if (aciertoX >= 0 && Reglas.firewallActivo()) ponerFlotante(TEXTOS_GRADO[ascenso], aciertoX, aciertoY)
            else Pantalla.mostrarFlotante(TEXTOS_GRADO[ascenso], Valores.FLOTANTE_COMBO_X,
                Valores.FLOTANTE_COMBO_Y + (t ? 14 : 0)) // y 22 -> 12, nunca en la franja de arriba
            flotanteMs = Nucleo.FLOTANTE_MS
            Sonido.tocar(Efectos.SUBE_COMBO)
        }
        flotanteBloqueX = -1; aciertoX = -1
    }

    // flotante alineado a la derecha en flotanteBloqueX; sus 6 px (font5 + sombra) justo encima del borde de llamas del
    // muro (como pronto en y 22, por la franja de arriba)
    function ponerFlotanteBloque(s: string): void {
        Pantalla.mostrarFlotante(s, Math.max(Valores.FLOTANTE_X_MIN, flotanteBloqueX - s.length * Nucleo.ANCHO_LETRA),
            Math.max(Valores.FLOTANTE_Y_MIN + Nucleo.FLOTANTE_SUBIDA, muroY - Valores.LLAMAS_DY - 6))
        flotanteMs = Nucleo.FLOTANTE_MS
    }

    function bloqueX(s: number): number { return 80 - ((26 * Reglas.bloquesFirewall() - 2) >> 1) + 26 * s }

    // ---- Dibujo, en este orden ----

    // adornos del campo, firewall, paquetes (las sondas delante del muro), rayo, chispas, anillos del PEM, impacto,
    // franja de arriba, consola, chispas de delante, tarjetas; sin los textos del panel (Panel.dibujar)
    export function dibujar(): void {
        const t = enTutorial(), sh = subidaTut()
        let dx = 0, dy = 0
        if (temblorMs > 0) {
            // desfase según el número de ciclo: cambia con las Reglas y se queda quieto en la pausa (nada tiembla
            // bajo el recuadro)
            const a = Math.idiv(temblorAmp * temblorMs + temblorTotalMs - 1, temblorTotalMs), w = 2 * a + 1
            dx = ((cicloN * 7) % w) - a; dy = ((cicloN * 13 + 5) % w) - a
        }
        screen.fillRect(0, Valores.LINEA_DATOS_Y1 + dy, 160, 1, Graficos.LINEAS)
        screen.fillRect(0, Valores.LINEA_DATOS_Y2 + dy, 160, 1, Graficos.LINEAS)
        const wy = Valores.LINEA_AVISO_Y - sh + dy
        // AHORRO 1: línea de aviso continua
        if (Valores.AHORRO >= 1) screen.fillRect(0, wy, 160, 1, Graficos.ACENTO_OSCURO)
        else {
            for (let k = 0; k < Valores.AVISO_TRAZOS; k++) {
                screen.fillRect(dx + 2 * Valores.AVISO_TRAZO * k, wy, Valores.AVISO_TRAZO, 1, Graficos.ACENTO_OSCURO)
            }
        }
        const parpadeo = (partidaMs % (2 * Valores.AVISO_PARPADEO_MS)) < Valores.AVISO_PARPADEO_MS
        if (Reglas.firewallActivo()) {
            const k = Reglas.bloquesFirewall(), x0 = bloqueX(0) + dx
            const y = (fase == Fase.FirewallEntra ? entradaY() : Reglas.firewallY()) + dy
            Graficos.dibujarLlamas(x0, 26 * k - 2, y - Valores.LLAMAS_DY)
            const bloqueAct = Reglas.bloqueActivo()
            for (let s = 0; s < k; s++) if (Reglas.bloqueEntero(s))
                Graficos.dibujarBloque(x0 + 26 * s, y, Reglas.bloqueTipo(s),
                    Reglas.bloqueValor(s), Reglas.bloqueAux(s), s == bloqueAct, parpadeo)
        }
        const lenta = Reglas.camaraLentaMs() > 0
        for (let i = 0; i < Valores.CUPO_PAQUETES; i++) {
            if (!Reglas.hayPaquete(i)) continue
            Graficos.dibujarPaquete(carrilX(Reglas.paqueteCarril(i)) + dx, Reglas.paqueteY(i) + dy,
                Reglas.paqueteTipo(i), Reglas.paqueteValor(i), Reglas.paqueteAux(i),
                Reglas.paqueteAciertos(i), Reglas.paqueteAviso(i) && parpadeo, lenta)
        }
        const lineaY = Valores.LINEA_NUCLEO_Y - sh
        if (impactoMs > 0) { // el paquete se hunde en la línea del núcleo
            const h = Math.idiv(Valores.ALTO_PAQUETE * impactoMs + Valores.IMPACTO_HUNDIR_MS - 1,
                Valores.IMPACTO_HUNDIR_MS)
            screen.fillRect(impactoX + dx, lineaY - h, Valores.ANCHO_PAQUETE, h, Graficos.CUERPO_PAQUETE)
            screen.fillRect(impactoX + dx, lineaY - h, Valores.ANCHO_PAQUETE, 1, Graficos.PELIGRO)
        }
        if (rayoMs > 0) Graficos.dibujarRayo(rayoX + dx, rayoY + dy)
        dibujarChispas(false, dx, dy)
        if (pemMs > 0) {
            const g = Math.idiv(Valores.ANILLO_PEM_CRECE * (Valores.ANILLO_PEM_MS - pemMs), Valores.ANILLO_PEM_MS)
            screen.drawCircle(80, lineaY, Valores.ANILLO_PEM_R0 + g, Graficos.BLANCO)
            screen.drawCircle(80, lineaY, Valores.ANILLO_PEM_R0 + Valores.ANILLO_PEM_DR + g, Graficos.BRILLO_NUCLEO)
            screen.drawCircle(80, lineaY, Valores.ANILLO_PEM_R0 + 2 * Valores.ANILLO_PEM_DR + g, Graficos.ACENTO)
        }
        if (Valores.VER_CARRILES) dibujarCarriles()
        if (!t) {
            screen.fillRect(0, 0, 160, Valores.ALTO_PANEL - 1, Graficos.TINTA)
            screen.fillRect(0, Valores.ALTO_PANEL - 1, 160, 1, Graficos.MARCO)
        }
        dibujarConsola(Valores.CONSOLA_Y - sh)
        dibujarChispas(true, 0, 0)
        // núcleo perdido y fin de partida: el Calliope Hacker ve la alarma (con el cartel «¡NÚCLEO PERDIDO!» encima);
        // después de las chispas de delante, solo el campo y 10 a 91
        if (recuadroAlarma) {
            Pantalla.dibujarRecuadro(0, Valores.CAMPO_Y0, 160, Valores.LINEA_NUCLEO_Y)
            Graficos.dibujarHackerTarjeta(Valores.PERDIDO_FIGURA_X, Valores.PERDIDO_FIGURA_Y, false, true, faseMs)
        }
        if (fase == Fase.SectorSeguro) Panel.dibujarTarjeta(vista(), 0, faseMs)
        else if (fase == Fase.Final) Panel.dibujarTarjeta(vista(), 1, faseMs)
    }

    function dibujarChispas(delante: boolean, dx: number, dy: number): void {
        for (let k = 0; k < Valores.MAX_CHISPAS; k++)
            if (chVida[k] > 0 && chDelante[k] == delante) {
                screen.setPixel(Math.idiv(chX[k], 1000) + dx, Math.idiv(chY[k], 1000) + dy, chColor[k])
            }
    }

    // fase del pulso de la línea del núcleo y del disco: tanto por mil del ciclo de 1000 ms (AHORRO 1: quieto)
    function pulso(t: number): number {
        return Valores.AHORRO >= 1 ? 500 : Math.idiv((t % Valores.PULSO_NUCLEO_MS) * 1000, Valores.PULSO_NUCLEO_MS)
    }

    // consola con el borde de arriba en y (94; tutorial 86): encima la línea del núcleo; núcleo, celdas + flechas
    // + corchete, indicadores
    function dibujarConsola(y: number): void {
        const cerrado = Reglas.cierreMs() > 0, p = pulso(partidaMs)
        screen.fillRect(0, y, 160, 120 - y, Graficos.TINTA)
        if (destelloMs > 0) screen.fillRect(0, y - 2, 160, 2, Graficos.PELIGRO) // impacto en el núcleo: 300 ms en rojo
        else Graficos.dibujarLineaNucleo(y - 2, cerrado, p)
        Graficos.dibujarNucleo(Valores.NUCLEO_CX,
            y + Valores.NUCLEO_CY - Valores.CONSOLA_Y, Reglas.anillos(), p, destelloMs > 0)
        Graficos.dibujarCeldas(Reglas.patron(), Reglas.ochoBits(), Reglas.nibble(), Reglas.autobitMs() > 0,
            cerrado ? (((partidaMs >> 5) & 1) ? 1 : -1) : 0, y)
        Graficos.dibujarIndicadores(Valores.INDICADORES_X,
            y + Valores.INDICADORES_Y - Valores.CONSOLA_Y, Reglas.camaraLentaMs(), Reglas.autobitMs())
    }

    // Valores.VER_CARRILES: bordes de los carriles y el patrón que pide cada paquete, en binario
    function dibujarCarriles(): void {
        for (let l = 0; l <= Valores.CARRILES; l++) {
            screen.fillRect(Valores.CARRIL_X0 + Valores.ANCHO_CARRIL * l - 1,
                Valores.CAMPO_Y0, 1, Valores.CAMPO_Y1 - Valores.CAMPO_Y0, Graficos.LINEAS)
        }
        for (let i = 0; i < Valores.CUPO_PAQUETES; i++) {
            if (!Reglas.hayPaquete(i)) continue
            const r = Reglas.patronPedido(i)
            let s = ""
            for (let b = Reglas.ochoBits() ? 7 : 3; b >= 0; b--) s += (r >> b) & 1
            screen.print(s, carrilX(Reglas.paqueteCarril(i)), Reglas.paqueteY(i) - 6, Graficos.AMARILLO, image.font5)
        }
    }

    export function vista(): Vista {
        v.fase = fase; v.sector = sector; v.oleada = oleada
        v.oleadaSinFin = oleadaSinFin; v.puntos = Reglas.puntos(); v.combo = Reglas.combo()
        v.grado = Reglas.grado(); v.ventanaPct = Math.idiv(Reglas.ventanaMs() * 100, Valores.VENTANA_COMBO_MS)
        v.patron = Reglas.patron()
        v.nibble = Reglas.nibble(); v.ochoBits = Reglas.ochoBits()
        v.anillos = Reglas.anillos(); v.bloques = Reglas.bloquesFirewall()
        let enteros = 0
        if (Reglas.firewallActivo()) {
            for (let s = 0; s < Reglas.bloquesFirewall(); s++) if (Reglas.bloqueEntero(s)) enteros++
        }
        v.bloquesEnteros = enteros
        v.camaraLentaMs = Reglas.camaraLentaMs(); v.autobitMs = Reglas.autobitMs()
        v.cerrado = Reglas.cierreMs() > 0; v.extra = extra; v.modo = modo
        v.tiempoMs = partidaMs; v.enFirewall = enFirewall; v.puntosSector = Reglas.puntos() - puntosAntes
        return v
    }

    // Resultado { puntos, extra, cuenta } para alSalir y el fin de partida (extra: sectores 1 a 6, sin fin 100 +
    // oleada; cuenta = false si no se pulsó ningún botón). Anota las estadísticas (mejor combo, mejor oleada sin fin)
    // de forma que llamarla dos veces no cambia nada.
    export function resultado(): Flujo.Resultado {
        if (modo != ModoJuego.Tutorial) {
            // U16
            if (Reglas.mejorCombo() > Progreso.mejorCombo()) Progreso.ponerMejorCombo(Reglas.mejorCombo())
            if (modo == ModoJuego.SinFin && oleadaSinFin > Progreso.mejorOleada()) {
                Progreso.ponerMejorOleada(oleadaSinFin)
            }
        }
        return { puntos: Reglas.puntos(), extra: extra, cuenta: huboBotones }
    }

    // se ve una tarjeta (el Panel entonces no dibuja valores)
    export function tapado(): boolean { return fase == Fase.SectorSeguro || fase == Fase.Final }

    // toca la paleta de tarjeta con los colores de la figura (Graficos.aspecto después de una pausa): tarjeta del
    // sector, tarjeta final, núcleo perdido con recuadro
    export function tarjetaVisible(): boolean {
        return fase == Fase.SectorSeguro || fase == Fase.Final || recuadroAlarma
    }

    // paquetes + bloques del firewall + chispas + 1 mientras sube un flotante
    export function objetosPrueba(): number {
        let n = Reglas.cantidad() + (flotanteMs > 0 ? 1 : 0)
        if (Reglas.firewallActivo()) for (let s = 0; s < Reglas.bloquesFirewall(); s++) if (Reglas.bloqueEntero(s)) n++
        for (let k = 0; k < Valores.MAX_CHISPAS; k++) if (chVida[k] > 0) n++
        return n
    }

    // ---- Tutorial ----

    // Mundo del paso 0 a 5 del tutorial (TUT_1 a TUT_6), 6 = pantalla final; también para repetir un paso (el mismo
    // mundo otra vez). 3 anillos en cada paso; los paquetes parados bajan con TUT_V_PARADA y se quedan en su y de
    // parada (en la zona de aviso siguen parpadeando).
    export function cargarTutorial(paso: number): void {
        Reglas.vaciarCampo()
        Reglas.ponerAnillos(Valores.NUCLEO_MAX)
        tutQuedan = 0
        tutCambiosBase = Reglas.cambiosDesdeAcierto() // los cambios de antes del paso no cuentan
        Reglas.borrarCombo()                            // pasos 1 a 5 sin «x2»: «+25 BIT» se sigue viendo
        if (paso == 0 || paso == 2) Reglas.ponerPatron(0) // los pasos 1 y 3 empiezan con 0000
        else if (paso == 3) Reglas.ponerPatron(5)       // paso 4: 0101 (al repetir vuelve)
        else if (paso == 4) Reglas.ponerPatron(7)       // paso 5: 0111
        // los paquetes parados empiezan en TUT_INICIO_Y y salen de debajo de la franja de texto: objetivo tras 1 s
        if (paso == 1) ponerParado(8, 2, Valores.TUT_V_PARADA, Valores.TUT_PARADA_Y)
        else if (paso == 2) ponerParado(5, 3, Valores.TUT_V_PARADA, Valores.TUT_PARADA_Y)
        else if (paso == 3) ponerParado(7, 2, Valores.TUT_V_PARADA, Valores.TUT_PARADA_Y)
        else if (paso == 4) {
            ponerParado(3, 1, Valores.TUT_V_PARADA, 30)
            // el 12 baja más rápido: es el más cercano en cuanto se ven los dos (se para en y 56, zona de aviso)
            ponerParado(12, 4, Valores.TUT_OLEADA_V, Valores.TUT_AVISO_Y + 6)
        } else if (paso == 5) {
            tutQuedan = TUT_VALORES.length; tutMs = Valores.TUT_OLEADA_PAUSA_MS // primer paquete en el ciclo siguiente
        }
        Reglas.borrarSucesos()
    }

    function ponerParado(valor: number, carril: number, v: number, paradaY: number): void {
        Reglas.ponerPaqueteY(Reglas.crearPaquete(Paquete.Normal, valor, 0, carril, v, paradaY), Valores.TUT_INICIO_Y)
    }

    // paso 6: seis paquetes, uno cada 2500 ms, a 10 px/s, sin parada (desde y -2: son objetivo en cuanto se ven
    // bajo la franja)
    function seguirOleadaTutorial(): void {
        tutMs += CICLO
        if (tutMs < Valores.TUT_OLEADA_PAUSA_MS) return
        tutMs = 0
        const j = TUT_VALORES.length - tutQuedan
        Reglas.ponerPaqueteY(Reglas.crearPaquete(Paquete.Normal,
            TUT_VALORES[j], 0, TUT_CARRILES[j], Valores.TUT_OLEADA_V, -1000),
            Valores.APARECE_Y)
        tutQuedan--
    }

    export function ponerGuion(activo: boolean): void { Reglas.ponerGuion(activo) }

    // ---- Título ----
    // consola y núcleo para dibujarTitulo: cuatro celdas oscuras, tres anillos, línea del núcleo y disco que
    // laten; sin paquetes
    export function dibujarFondoTitulo(tt: number): void {
        const y = Valores.CONSOLA_Y, p = pulso(tt)
        screen.fillRect(0, y, 160, 120 - y, Graficos.TINTA)
        Graficos.dibujarLineaNucleo(y - 2, false, p)
        Graficos.dibujarNucleo(Valores.NUCLEO_CX, Valores.NUCLEO_CY, Valores.NUCLEO_MAX, p, false)
        Graficos.dibujarCeldas(0, false, 0, false, 0, y)
    }
}
