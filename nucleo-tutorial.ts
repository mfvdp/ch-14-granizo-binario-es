// Plantilla: marco del tutorial, separado del juego.
// El juego entrega un Guion: sus pasos (clave del título, clave de la pista, número de aciertos, y si quiere el
// símbolo de un botón y una condición estaHecho) y funciones que mueven y dibujan su propio mundo del tutorial.
// El marco hace lo demás: pasos numerados «n/N» con puntos de progreso, el símbolo del botón que parpadea hasta el
// primer acierto, mensaje de acierto con sonido y una pausa antes del paso siguiente, el mensaje de otra vez, un
// tope de 40 s por paso (nadie se queda atascado), la pantalla final (TUT_DONE: A -> jugar, B -> título) y la
// salida manteniendo un botón (normalmente ABAJO, Guion.botonSalir) durante 1,5 s con una barra de progreso.
// El botón de menú (pausa, «Salir del tutorial») lo lleva el Flujo. Todos los relojes son sumas de dt: se
// paran mientras se ve la pausa. El tutorial nunca guarda nada.
// El juego avisa de los aciertos desde su propia simulación: Tutorial.avanzar() (+1 hacia la meta),
// Tutorial.reintentar() (progreso a 0, «¡Otra vez!»), Tutorial.mostrarMensaje(clave), Tutorial.parpadearPista(), o una
// condición estaHecho() en el paso, que se pregunta en cada imagen.

namespace Tutorial {
    export enum Suceso { Nada, Terminado, Cancelado }

    export interface Paso {
        titulo: string                 // clave del catálogo, color de acento (máx. 20 letras)
        pista: string                  // clave del catálogo, color de texto (máx. 26 letras)
        meta: number                   // aciertos necesarios (los puntitos); 0 = solo estaHecho() termina el paso
        boton?: string                 // símbolo del botón («A», «B», ...) que parpadea hasta el primer acierto
        estaHecho?: () => boolean      // se pregunta en cada imagen del paso: true = paso hecho
    }

    export interface Guion {
        pasos: Paso[]
        alIniciar: () => void                                          // montar el mundo del tutorial (luego el paso 0)
        alActualizar: (dt: number, i: Botones.EstadoBotones, paso: number) => void // paso = 0..N-1, N = pantalla final
        alDibujar: (paso: number) => void                              // mundo y panel; el marco dibuja encima
        alEmpezarPaso?: (paso: number) => void                         // empieza un paso (también N, la pantalla final)
        alDetener?: () => void                                         // se deja el tutorial (fin, salida, pausa)
        franjaY?: number                                               // arriba de la franja de texto (normalmente 13)
        botonX?: number                                                // recuadro del botón (normalmente 48, 70)
        botonY?: number
        botonSalir?: number                                            // bit del botón para salir (Botones.D);
                                                                       // mantenido 1,5 s; que el tutorial no lo use así
        textoSalir?: string                                            // clave de la pista (normalmente "TUT_ABORT";
                                                                       // "TUT_ABORT_B" para Botones.B, máx. 24)
    }

    const FASE_JUEGO = 0, FASE_ELOGIO = 1
    const SIN_BOTONES: Botones.EstadoBotones = { mantenidos: 0, pulsados: 0, soltados: 0 }

    let guion: Guion = null
    let activo = false
    let numeroPaso = 0                 // 0..N-1, N = pantalla final
    let fase = FASE_JUEGO
    let faseMs = 0
    let pasoMs = 0
    let reloj = 0
    let progresoN = 0
    let primerExito = false
    let mantenidoMs = 0
    let claveMensaje = ""
    let colorMensaje = 1
    let mensajeMs = 0
    let pistaParpadea = 0
    const numeros: string[] = []       // «1/N» ... guardados (ningún texto nuevo en cada imagen)
    // textos traducidos; se buscan otra vez solo cuando cambian la clave del título o de la pista o el mensaje
    // (Textos.texto crea un texto nuevo en cada llamada). Se guardan por la clave y no por el número del paso:
    // un juego puede cambiar pasos[i].titulo o pista dentro de un paso para hacer subpasos.
    let tituloGuardado = "", pistaGuardada = ""
    let textoTitulo = "", textoPista = "", textoSalida = "", textoMensaje = ""

    function cantidad(): number { return guion ? guion.pasos.length : 0 }

    export function iniciar(s: Guion): void {
        guion = s
        activo = true
        reloj = 0
        mantenidoMs = 0
        claveMensaje = ""
        tituloGuardado = ""
        pistaGuardada = ""
        while (numeros.length > 0) numeros.pop()
        for (let k = 0; k < s.pasos.length; k++) numeros.push((k + 1) + "/" + s.pasos.length)
        s.alIniciar()
        empezarPaso(0)
    }

    // Sale del tutorial y llama una vez a la función alDetener del guion. El Flujo la llama al terminar, al cancelar y
    // en pausa -> salir.
    export function detener(): void {
        if (!activo) return
        activo = false
        if (guion && guion.alDetener) guion.alDetener()
    }

    export function estaActivo(): boolean { return activo }
    function bitSalir(): number { return guion && guion.botonSalir ? guion.botonSalir : Botones.D }
    export function paso(): number { return numeroPaso }
    export function estaJugando(): boolean { return activo && fase == FASE_JUEGO && numeroPaso < cantidad() }
    export function cantidadProgreso(): number { return progresoN }
    export function relojMs(): number { return reloj }

    function empezarPaso(n: number): void {
        numeroPaso = n
        fase = FASE_JUEGO
        faseMs = 0
        pasoMs = 0
        progresoN = 0
        primerExito = false
        pistaParpadea = 0
        if (guion.alEmpezarPaso) guion.alEmpezarPaso(n)
    }

    // ---- lo llama el juego ----
    // Muestra un mensaje corto (clave del catálogo) como cartel sobre el tutorial.
    export function mostrarMensaje(clave: string, color?: number): void {
        claveMensaje = clave
        textoMensaje = Textos.texto(clave)
        colorMensaje = color === undefined ? ValoresJuego.COLOR_TEXTO : color
        mensajeMs = 0
    }

    // Se alcanzó la meta del paso (también al llegar al tope de 40 s): «¡Genial!» con sonido, pausa y paso siguiente.
    export function lograr(): void {
        if (!estaJugando()) return
        fase = FASE_ELOGIO
        faseMs = 0
        mostrarMensaje("TUT_GOOD", ValoresJuego.COLOR_ACENTO)
        Sonido.tocar(Sonido.EXITO)
    }

    // Un acierto hacia la meta del paso (n > 1 para varios a la vez, por ejemplo cosas recogidas).
    export function avanzar(n?: number): void {
        if (!estaJugando()) return
        const k = n === undefined ? 1 : n
        for (let j = 0; j < k && estaJugando(); j++) {
            progresoN++
            primerExito = true
            const t = guion.pasos[numeroPaso].meta
            if (t > 0 && progresoN >= t) lograr()
        }
    }

    // Un intento fallido: el progreso vuelve a 0 y sale «¡Otra vez!» (o la clave dada).
    export function reintentar(clave?: string): void {
        if (!estaJugando()) return
        progresoN = 0
        mostrarMensaje(clave ? clave : "TUT_RETRY", ValoresJuego.COLOR_TEXTO)
    }

    // Hace parpadear la línea de la pista en el color de acento (por ejemplo, si el jugador hizo algo mal).
    export function parpadearPista(): void { pistaParpadea = Nucleo.TUT_PISTA_PARPADEO_MS }

    // ---- actualizar ----
    export function actualizar(dt: number, i: Botones.EstadoBotones): Suceso {
        if (!activo) return Suceso.Nada
        reloj += dt
        if (claveMensaje.length > 0) {
            mensajeMs += dt
            if (mensajeMs >= Nucleo.TUT_MENSAJE_MS) claveMensaje = ""
        }
        if (pistaParpadea > 0) pistaParpadea = Math.max(0, pistaParpadea - dt)
        // salir: mantener el botón de salida (normalmente ABAJO) durante Nucleo.TUT_SALIR_MANTENER_MS
        if (i.mantenidos & bitSalir()) {
            mantenidoMs += dt
            if (mantenidoMs >= Nucleo.TUT_SALIR_MANTENER_MS) { detener(); return Suceso.Cancelado }
        } else mantenidoMs = 0

        const n = cantidad()
        if (numeroPaso >= n) {
            // pantalla final: A -> jugar, B -> título; el mundo sigue moviéndose sin botones
            guion.alActualizar(dt, SIN_BOTONES, numeroPaso)
            if (i.pulsados & Botones.A) { detener(); Sonido.tocar(Sonido.MENU_OK); return Suceso.Terminado }
            if (i.pulsados & Botones.B) { detener(); Sonido.tocar(Sonido.MENU_VOLVER); return Suceso.Cancelado }
            return Suceso.Nada
        }

        guion.alActualizar(dt, i, numeroPaso)
        if (!activo) return Suceso.Nada
        if (fase == FASE_ELOGIO) {
            faseMs += dt
            if (faseMs >= Nucleo.TUT_PASO_PAUSA_MS) empezarPaso(numeroPaso + 1)
            return Suceso.Nada
        }
        const st = guion.pasos[numeroPaso]
        if (st.estaHecho && st.estaHecho()) { primerExito = true; lograr(); return Suceso.Nada }
        pasoMs += dt
        if (pasoMs >= Nucleo.TUT_PASO_MAX_MS) lograr()           // nadie se queda atascado
        return Suceso.Nada
    }

    // ---- dibujar ----
    export function dibujar(): void {
        if (!guion) return
        const n = cantidad()
        guion.alDibujar(numeroPaso)
        const actual = numeroPaso < n ? guion.pasos[numeroPaso] : null
        const tk = actual ? actual.titulo : "TUT_DONE",
            hk = actual ? actual.pista : "TUT_DONE_H"
        if (tk != tituloGuardado || hk != pistaGuardada) {
            tituloGuardado = tk
            pistaGuardada = hk
            textoTitulo = Textos.texto(tk)
            textoPista = Textos.texto(hk)
            textoSalida = Textos.texto(guion.textoSalir || "TUT_ABORT")
            textoMensaje = Textos.texto(claveMensaje)
        }
        const sy = guion.franjaY === undefined ? 13 : guion.franjaY
        // franja de texto: título del paso (acento) en sy + 3, pista (texto) en sy + 13
        screen.fillRect(0, sy, Nucleo.ANCHO_PANTALLA, 23, ValoresJuego.COLOR_FONDO)
        Pantalla.imprimirCentrado(textoTitulo, sy + 3, ValoresJuego.COLOR_ACENTO)
        const parpadea = pistaParpadea > 0 && Math.idiv(pistaParpadea, 150) % 2 == 0
        Pantalla.imprimirCentrado(textoPista, sy + 13,
            parpadea ? ValoresJuego.COLOR_ACENTO : ValoresJuego.COLOR_TEXTO)
        if (numeroPaso < n) {
            const st = guion.pasos[numeroPaso]
            // número del paso arriba a la izquierda (sobre su propia mancha oscura encima de la franja), puntos de
            // progreso a la derecha dentro de la franja
            if (sy >= 12) {
                screen.fillRect(0, sy - 12, 22, 11, ValoresJuego.COLOR_FONDO)
                screen.print(numeros[numeroPaso], 2, sy - 10, ValoresJuego.COLOR_APAGADO, image.font5)
            }
            const meta = st.meta
            const hecho = fase == FASE_ELOGIO ? meta : Math.min(progresoN, meta)
            for (let k = 0; k < meta; k++) {
                const x = 158 - (meta - k) * 5 + 2
                if (k < hecho) screen.fillRect(x, sy + 3, 3, 3, ValoresJuego.COLOR_ACENTO)
                else screen.drawRect(x, sy + 3, 3, 3, ValoresJuego.COLOR_MARCO)
            }
            // el botón que se pide parpadea hasta el primer acierto del paso
            if (st.boton && fase == FASE_JUEGO && !primerExito
                && (reloj % Nucleo.TUT_BOTON_PARPADEO_MS) < (Nucleo.TUT_BOTON_PARPADEO_MS >> 1)) {
                const kx = guion.botonX === undefined ? 48 : guion.botonX
                const ky = guion.botonY === undefined ? 70 : guion.botonY
                screen.fillRect(kx, ky, 10, 11, ValoresJuego.COLOR_ACENTO)
                screen.drawRect(kx, ky, 10, 11, ValoresJuego.COLOR_FONDO)
                screen.print(st.boton, kx + 2, ky + 2, ValoresJuego.COLOR_TEXTO_ACENTO, image.font8)
            }
        }
        if (claveMensaje.length > 0) Pantalla.dibujarCartel(textoMensaje, colorMensaje, mensajeMs)
        // pista de salida fija abajo a la derecha sobre una franja oscura, encima la barra de progreso de la salida
        screen.fillRect(0, 111, Nucleo.ANCHO_PANTALLA, 9, ValoresJuego.COLOR_FONDO)
        Pantalla.imprimirAuto(textoSalida,
            Nucleo.ANCHO_PANTALLA - 2 - textoSalida.length * Nucleo.ANCHO_LETRA, 112, ValoresJuego.COLOR_APAGADO)
        if (mantenidoMs > 0) {
            screen.fillRect(60, 106, 40, 3, ValoresJuego.COLOR_MARCO)
            screen.fillRect(60, 106, Math.idiv(40 * Math.min(mantenidoMs, Nucleo.TUT_SALIR_MANTENER_MS),
                Nucleo.TUT_SALIR_MANTENER_MS), 3, ValoresJuego.COLOR_TEXTO)
        }
    }
}
