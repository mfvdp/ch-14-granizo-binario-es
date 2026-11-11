// Guion del tutorial para el marco de la plantilla: TutorialJuego.guion (un Tutorial.Guion).
//
// El marco de la plantilla hace la franja de texto (y 0 a 22), los puntos de avance, el símbolo del botón que parpadea
// en (149, 97), «¡Genial!» con pausa, los mensajes para repetir, el límite de 40 s por paso, la pantalla final (A ->
// Flujo.jugar(0) = sectores desde el sector 1, B -> título), la salida (mantener B 1,5 s) y la pausa («Salir del
// tutorial»). Este guion solo pone el mundo y las condiciones de éxito: el Juego monta el mundo de cada paso
// (Juego.cargarTutorial, consola 8 px más arriba, paquetes parados) y avisa de los sucesos con sus ganchos del tutorial
// (alAcertar, alFallar, alImpacto, alCambiarBit); el guion los convierte en Tutorial.avanzar, Tutorial.reintentar y
// Tutorial.mostrarMensaje y dibuja las flechas de ayuda de los pasos 1 y 3.
//
// Pasos: 1 encender el bit 8; 2 acertar al 8 (patrón erróneo -> TUT_WRONG, el paquete espera); 3 acertar al 5 (flechas
// sobre las celdas 4 y 1); 4 acertar al 7 con un solo cambio (más -> repetir con TUT_MOREBITS; B primero cuenta 4
// cambios); 5 acertar al 12 antes que al 3 (primero el 3 -> repetir con TUT_LOWEST); 6 seis paquetes: se acepta un
// impacto en el núcleo, el segundo vuelve a empezar la oleada. Repetir monta de nuevo el mundo del paso después de que
// Juego.actualizar ha terminado (nunca dentro del bucle de sucesos del Juego). La línea de la pista parpadea tras 15 s
// sin éxito en los pasos 1 a 5. No se guarda nada (el tutorial nunca cuenta).

namespace TutorialJuego {
    // números de los pasos (P = paso, pasos 1 a 6)
    const P_BIT = 0, P_RAYO = 1, P_FORMAR = 2, P_UNO = 3, P_CERCANO = 4, P_OLEADA = 5
    const PAQUETES_OLEADA = 6                    // paso 6: valores 9 11 3 7 5 13 (Juego.cargarTutorial)
    const CERCANO_PRIMERO = 12                   // paso 5: el paquete más cercano
    const FLECHA_VAIVEN_MS = 600                 // las flechas del paso 3 suben y bajan 1 px

    let pasoActual = 0                           // paso para el que se montó el mundo
    let pasoMs = 0                               // tiempo en el paso desde que se (re)montó el mundo
    let parpadeoMs = 0                           // próximo parpadeo de la pista (pasos 1 a 5)
    // montar de nuevo el mundo del paso después de Juego.actualizar (repetir)
    let recargar = false
    let flechaPulsada = false                    // paso 1: se pulsó una flecha (se acaba la ayuda de las flechas)
    let aciertos = 0, impactos = 0               // paso 6

    function pasoActivo(paso: number): boolean { return Tutorial.estaJugando() && Tutorial.paso() == paso }

    function revisarAcierto(i: number, cambios: number): void {
        const paso = Tutorial.paso()
        if (!Tutorial.estaJugando()) return
        if (paso == P_RAYO || paso == P_FORMAR) Tutorial.avanzar()
        else if (paso == P_UNO) {
            if (cambios == 1) Tutorial.avanzar()
            else { Tutorial.reintentar("TUT_MOREBITS"); recargar = true }   // el patrón vuelve a 0101, un 7 nuevo
        } else if (paso == P_CERCANO) {
            // el patrón después del rayo es el valor del paquete acertado (en los paquetes normales,
            // patrón pedido = valor)
            if (Juego.vista().patron == CERCANO_PRIMERO) Tutorial.avanzar()
            else { Tutorial.reintentar("TUT_LOWEST"); recargar = true }     // los dos paquetes vuelven, patrón 0111
        } else if (paso == P_OLEADA) { aciertos++; Tutorial.avanzar() }
    }

    function revisarFallo(): void {
        const paso = Tutorial.paso()
        // el puerto se cierra como en el juego; aquí además sale el mensaje
        if (Tutorial.estaJugando() && paso >= P_RAYO && paso <= P_CERCANO) Tutorial.mostrarMensaje("TUT_WRONG")
    }

    function revisarImpacto(): void {
        if (!pasoActivo(P_OLEADA)) return
        impactos++
        // 3 anillos, la oleada otra vez, el patrón se queda
        if (impactos >= 2) { Tutorial.reintentar(); recargar = true }
    }

    function notarCambio(patron: number): void { flechaPulsada = true }

    function montarPaso(paso: number): void {
        pasoActual = paso
        pasoMs = 0
        parpadeoMs = Valores.TUT_PARPADEO_MS
        recargar = false
        flechaPulsada = false
        aciertos = 0; impactos = 0
        Juego.cargarTutorial(paso)
    }

    // paso 1: las cuatro flechas se iluminan una tras otra (< ^ v >, 300 ms cada una) hasta que se pulsa
    // el primer botón
    function rondaFlechas(): void {
        const k = Math.idiv(pasoMs, Valores.TUT_FLECHA_MS) % 4
        const x = Valores.CELDA4_X0 + Valores.CELDA4_DX * k + Valores.FLECHA4_DX,
            y = Valores.CONSOLA_Y - Valores.TUT_SUBIDA + 15
        screen.drawRect(x - 2, y - 2, 11, 9, Graficos.AMARILLO)
    }

    // paso 3: flechas pequeñas sobre las celdas 4 y 1 (los bits que faltan), encima de la línea del núcleo,
    // hasta el acierto
    function flechasCeldas(): void {
        const pat = Juego.vista().patron
        const y = Valores.LINEA_NUCLEO_Y - Valores.TUT_SUBIDA - 6 - (Math.idiv(pasoMs, FLECHA_VAIVEN_MS) & 1)
        for (let k = 1; k < 4; k += 2) {
            if (pat & (8 >> k)) continue
            const cx = Valores.CELDA4_X0 + Valores.CELDA4_DX * k + (Valores.CELDA4_ANCHO >> 1)
            for (let r = 0; r < 4; r++) screen.fillRect(cx - 3 + r, y + r, 7 - 2 * r, 1, Graficos.AMARILLO)
        }
    }

    export const guion: Tutorial.Guion = {
        pasos: [
            { titulo: "TUT_1", pista: "TUT_1H", meta: 1, boton: "<",
                estaHecho: () => (Juego.vista().patron & 8) != 0 },
            { titulo: "TUT_2", pista: "TUT_2H", meta: 1, boton: "A" },
            { titulo: "TUT_3", pista: "TUT_3H", meta: 1, boton: "A" },
            { titulo: "TUT_4", pista: "TUT_4H", meta: 1, boton: "v" },
            { titulo: "TUT_5", pista: "TUT_5H", meta: 1, boton: "A" },
            { titulo: "TUT_6", pista: "TUT_6H", meta: PAQUETES_OLEADA, boton: "A",
                estaHecho: () => aciertos + impactos >= PAQUETES_OLEADA },
        ],
        alIniciar: () => {
            Juego.alAcertar = revisarAcierto; Juego.alFallar = revisarFallo
            Juego.alImpacto = revisarImpacto; Juego.alCambiarBit = notarCambio
            Juego.iniciar(ModoJuego.Tutorial, 1, Valores.TUT_SEMILLA)
            Juego.ponerGuion(true)
        },
        alEmpezarPaso: (paso: number) => { montarPaso(paso) },
        alActualizar: (dt: number, i: Botones.EstadoBotones, paso: number) => {
            pasoMs += dt
            Juego.actualizar(dt, i)
            if (recargar && Tutorial.estaJugando()) montarPaso(pasoActual)
            recargar = false
            if (paso < P_OLEADA && Tutorial.estaJugando() && pasoMs >= parpadeoMs) {
                Tutorial.parpadearPista()
                parpadeoMs += Valores.TUT_PARPADEO_MS
            }
        },
        alDibujar: (paso: number) => {
            Juego.dibujar()
            Panel.dibujar(Juego.vista(), true)
            if (paso == P_BIT && !flechaPulsada && Tutorial.estaJugando()) rondaFlechas()
            else if (paso == P_FORMAR && Tutorial.estaJugando()) flechasCeldas()
            Pantalla.dibujarEncima()
        },
        alDetener: () => {
            Juego.detener()
            Juego.alAcertar = undefined; Juego.alFallar = undefined
            Juego.alImpacto = undefined; Juego.alCambiarBit = undefined
        },
        franjaY: 0,
        botonX: Valores.TUT_BOTON_X,
        botonY: Valores.TUT_BOTON_Y,
        botonSalir: Botones.B,
        textoSalir: "TUT_ABORT_B",
    }
}
