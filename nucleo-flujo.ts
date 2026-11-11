// Plantilla: arranque, menús y bucle principal como una sola máquina de estados. Una sola escena, sin
// pushScene, sin sprites del motor: todo se dibuja en game.onPaint directamente sobre `screen`, y game.runtime()
// es el único reloj.
//
// Recorrido: Arranque -> Intro (escenas del juego en una línea de tiempo; A o B salta desde 500 ms a la tarjeta
// del estudio) -> tarjeta del estudio «Calliope Hacker presenta» (A o B desde 1,5 s) -> tarjeta del título (rótulo
// del juego y sintonía) -> PreguntaTutorial (A tutorial, B seguir; solo en la primera visita al título tras
// encender y solo si el juego tiene tutorial) -> menú del título (opciones del juego).
// Título -> Jugando | Tutorial | Records | Intro | Pagina.
// Jugando o Tutorial -> Pausa (botón de menú; Continuar, Reiniciar o Salir del tutorial, Volumen, Al título).
// Jugando -> (el juego llama a Flujo.terminarPartida) -> Iniciales (si entra en los 5 mejores) -> FinPartida ->
// otra vez (A) | título (B).
// Pausa -> Reiniciar o Al título durante el juego: primero se apunta el resultado que lleva la partida, como si
// hubiera terminado (descripcion.alSalir); si entra en los 5 mejores se piden las iniciales, y luego sigue lo elegido.
// Solo el main.ts del juego tiene órdenes fuera de funciones: llama una vez a Flujo.iniciar(descripcion) con la
// descripción del juego.

namespace Animacion {
    // progreso en tanto por mil de x dentro de [a, b], limitado a 0..1000
    export function avance(x: number, a: number, b: number): number {
        if (x <= a) return 0
        if (x >= b) return 1000
        return Math.idiv((x - a) * 1000, b - a)
    }
    export function suaveFinal(p: number): number {
        const q = 1000 - p; return 1000 - Math.idiv(Math.idiv(q * q, 1000) * q, 1000)
    }
    export function suaveInicio(p: number): number { return Math.idiv(p * p, 1000) }
    export function suaveAmbos(p: number): number {
        if (p < 500) return Math.idiv(2 * p * p, 1000)
        const q = 1000 - p
        return 1000 - Math.idiv(2 * q * q, 1000)
    }
    export function mezclar(a: number, b: number, p: number): number { return a + Math.idiv((b - a) * p, 1000) }
    // onda triangular 0..1000..0 con el periodo dado
    export function triangulo(x: number, periodo: number): number {
        const h = periodo >> 1
        const ph = x % periodo
        return Math.idiv((ph < h ? ph : periodo - ph) * 1000, h)
    }
    // parte entera de la raíz cuadrada de n, con números enteros (en el aparato los decimales son lentos)
    export function raiz(n: number): number {
        if (n <= 0) return 0
        let x = n, y = (n + 1) >> 1
        while (y < x) { x = y; y = (x + Math.idiv(n, x)) >> 1 }
        return x
    }
    // color fuera de un círculo (cx, cy, r), en la zona de imagen y 12..107, en filas de 2 píxeles
    export function dibujarIris(cx: number, cy: number, r: number, color: number): void {
        for (let y = 12; y < 108; y += 2) {
            const dy = y + 1 - cy
            if (dy >= r || -dy >= r) { Pantalla.superficie().fillRect(0, y, 160, 2, color); continue }
            const hw = raiz(r * r - dy * dy)
            if (cx - hw > 0) Pantalla.superficie().fillRect(0, y, cx - hw, 2, color)
            if (cx + hw < 160)
                Pantalla.superficie().fillRect(cx + hw, y, 160 - cx - hw, 2, color)
        }
    }
}

namespace Flujo {
    export enum Estado {
        Arranque, Intro, Estudio, Titulo, PreguntaTutorial, Tutorial,
        Jugando, Pausa, Iniciales, FinPartida, Records, Pagina
    }

    // Acciones del menú del título
    export const ACCION_JUGAR = 0, ACCION_TUTORIAL = 1, ACCION_RECORDS = 2, ACCION_INTRO = 4, ACCION_PAGINA = 5
    export interface OpcionMenu {
        clave: string                  // clave del catálogo (máx. 11 letras)
        accion: number                 // ACCION_*
        valor?: number                 // ACCION_JUGAR: valor para alIniciarJuego; ACCION_PAGINA: número de página
    }

    export interface Escena {
        ms: number                                         // duración de la escena en ms
        alDibujar: (t: number, local: number) => void      // t = tiempo de la intro, local = ms de la escena
        linea?: string                                     // línea 1 del subtítulo (clave, máx. 26), se teclea
        lineaMs?: number                                   // ms después de empezar la escena
        linea2?: string                                    // línea 2 si hace falta (dos líneas: franja y 86..107)
        linea2Ms?: number
    }

    // Una página del juego que se abre desde el menú del título (se dibuja sobre el fondo del título, por ejemplo
    // para elegir un nivel).
    export interface Pagina {
        alEntrar?: () => void
        alActualizar: (i: Botones.EstadoBotones) => boolean // true = volver al menú del título (o llamar a Flujo.jugar)
        alDibujar: () => void
    }

    export interface Resultado { puntos: number; extra: number; cuenta?: boolean }

    export interface DescripcionJuego {
        catalogo?: { [clave: string]: string }             // el catálogo de textos del juego (un texto por clave)
        alArrancar?: () => void                            // tras el núcleo: imágenes, paletas, campos de memoria
        aspecto?: (m: number) => void                      // paleta y color de fondo para el estado m (sin destello)
        escenasIntro?: Escena[]                            // línea de tiempo de la intro; si falta: tarjeta
        partituraIntro?: () => void                        // llama a Sonido.nota(...); tiempos = tiempo de la intro
        alIniciarIntro?: () => void                        // empieza la intro (paleta, etc.)
        alDetenerIntro?: () => void
        alEmpezarTitulo?: () => void                       // empieza la tarjeta del título (antes de la sintonía)
        alDibujarTitulo: (tt: number, menuVisible: boolean) => void // fondo y rótulo (ayuda: Flujo.dibujarRotulo)
        motivoTitulo?: number[]                            // alturas de la sintonía del título, 0 = silencio
        pulsoTituloMs?: number
        lineaTitulo?: () => string                         // línea bajo el rótulo; si falta: «RÉCORD n INI»
        menu: OpcionMenu[]                                 // 1..8 opciones (6..8: dos columnas), <= 11 letras
        paginas?: Pagina[]
        alIniciarJuego: (valor: number) => void
        alActualizarJuego: (dt: number, i: Botones.EstadoBotones) => void // puede llamar a Flujo.terminarPartida(...)
        alDibujarJuego: () => void
        alPausarJuego?: () => void                         // se abre la pausa (quitar destellos, parar bucles)
        alReanudarJuego?: () => void                       // se cierra la pausa con Continuar
        alSalir?: () => Resultado                          // se sale por la pausa (reiniciar o al título): apunta
                                                           // tus campos y devuelve el resultado para apuntarlo, o null
        tutorial?: Tutorial.Guion
        lineasFin?: (o: Memoria.Desenlace) => string[]     // pares etiqueta/valor sobre la línea de puntos (máx. 2)
        recordFin?: (puntos: number) => number             // récord del modo ANTES de esta partida (>= 0) para la
                                                           // línea «Récord» y el aviso NUEVO RÉCORD, -1 = sin línea; se
                                                           // llama una vez en Flujo.terminarPartida antes de
                                                           // Memoria.apuntarResultado (si falta: Memoria.record)
        textoExtra?: (v: number) => string                 // texto del valor extra en la tabla de récords ("" = nada)
        objetosPrueba?: () => number                       // número de objetos del juego para la línea de diagnóstico
    }

    let g: DescripcionJuego = null
    let estado = Estado.Arranque
    let estadoAntesPausa = Estado.Jugando
    let tiempoEnEstado = 0
    let ultimaImagen = 0
    let tutorialOfrecido = false
    let valorJuego = 0
    let desenlace: Memoria.Desenlace = null
    let recordFinGancho = -2              // descripcion.recordFin: récord de antes, -1 = sin línea, -2 = sin gancho
                                          // (solo se pone en terminarPartida)
    const TRAS_FIN = 0, TRAS_REINICIO = 1, TRAS_TITULO = 2
    let trasIniciales = TRAS_FIN
    let relojTitulo = 0
    let entradaTituloPendiente = false
    let volumenPausa = 0
    let numeroPagina = 0
    let imagenesPorSegundo = 0, imagenes = 0, relojImagenes = 0, ultimoTiempoImagen = 0

    function estaPulsado(i: Botones.EstadoBotones, bit: number): boolean { return (i.pulsados & bit) != 0 }

    // ================================================================================== lo que usan los juegos

    // Arranca la plantilla con las funciones del juego. Llámala una vez desde el main.ts del juego.
    export function iniciar(descripcion: DescripcionJuego): void {
        g = descripcion
        if (g.catalogo) Textos.ponerCatalogoJuego(g.catalogo)
        Memoria.cargar()
        Sonido.preparar()
        scene.setBackgroundColor(ValoresJuego.COLOR_FONDO)
        image.setPalette(ValoresJuego.PALETA)
        if (g.alArrancar) g.alArrancar()
        Botones.preparar()
        ultimaImagen = game.runtime()
        game.onUpdate(hacerImagen)
        game.onPaint(dibujar)
        if (Nucleo.PRUEBA_ESTADO_INICIAL >= 0) saltarAEstado(Nucleo.PRUEBA_ESTADO_INICIAL)
        else trasArranque()
    }

    export function estadoActual(): number { return estado }
    export function tiempo(): number { return tiempoEnEstado }
    export function tiempoTitulo(): number { return relojTitulo }
    export function ultimoDesenlace(): Memoria.Desenlace { return desenlace }
    export function valorJuegoActual(): number { return valorJuego }

    // Empieza a jugar con un valor (nivel, reto ...). También se puede llamar desde una Pagina.
    export function jugar(valor: number): void {
        valorJuego = valor
        desenlace = null
        Pantalla.vaciar()
        if (g.aspecto) g.aspecto(Estado.Jugando)
        g.alIniciarJuego(valor)
        entrarEn(Estado.Jugando)
    }

    // El juego termina una partida (después de su propia animación de final): apunta puntos y extra (en los 5 mejores,
    // salvo si cuenta = false), toca el motivo del fin y muestra Iniciales (si entra en los 5 mejores) o FinPartida.
    // Pon antes los campos de memoria del juego. descripcion.recordFin (si existe) se llama aquí exactamente una vez,
    // antes de apuntar nada.
    export function terminarPartida(puntos: number, extra: number, cuenta?: boolean): void {
        recordFinGancho = g.recordFin ? g.recordFin(Math.max(0, Math.floor(puntos))) : -2
        if (cuenta === false) {
            Memoria.guardar()
            desenlace = { nuevoRecord: false, puesto: -1, puntos: Math.max(0, Math.floor(puntos)), extra: extra }
        } else desenlace = Memoria.apuntarResultado(puntos, extra)
        trasIniciales = TRAS_FIN
        Sonido.tocar(Sonido.FIN_PARTIDA)
        entrarEn(desenlace.puesto >= 0 ? Estado.Iniciales : Estado.FinPartida)
    }

    // Abre descripcion.paginas[i] desde cualquier estado (normalmente desde el juego o desde otra Pagina): resultado,
    // taller, mapa ... La página devuelve true en alActualizar() para ir al título, o llama ella misma a
    // Flujo.pagina(j) o Flujo.jugar(valor). Los números fuera de rango no hacen nada. Paleta: la del título.
    export function pagina(i: number): void {
        if (!g.paginas || i < 0 || i >= g.paginas.length) return
        numeroPagina = i
        Pantalla.vaciar()
        ponerAspecto(Estado.Titulo)
        entrarEn(Estado.Pagina)
    }

    // De vuelta a la tarjeta del título (con la animación del rótulo y la sintonía).
    export function irAlTitulo(): void { mostrarTitulo(true) }

    // ================================================================================== máquina de estados

    function entrarEn(m: Estado): void {
        const anterior = estado
        if (m == Estado.Pausa && (anterior == Estado.Jugando || anterior == Estado.Tutorial)) {
            estadoAntesPausa = anterior
            volumenPausa = Sonido.escalon()
        }
        if (Nucleo.REGISTRO_ESTADO) console.log("MODE " + m + " from=" + anterior + " ms=" + control.millis())
        estado = m
        tiempoEnEstado = 0
        Botones.olvidar()
        switch (m) {
            case Estado.Pausa:
                // quitar las paletas de destello del juego
                if (anterior == Estado.Jugando || anterior == Estado.Tutorial) {
                    if (g.alPausarJuego) g.alPausarJuego()
                }
                ponerAspecto(estadoAntesPausa)
                empezarPausa(estadoAntesPausa == Estado.Tutorial)
                break
            case Estado.Iniciales:
                empezarIniciales(desenlace ? desenlace.puesto : 0, desenlace ? desenlace.puntos : 0)
                break
            case Estado.Pagina:
                if (g.paginas && g.paginas[numeroPagina].alEntrar) g.paginas[numeroPagina].alEntrar()
                break
            default:
                break
        }
    }

    function ponerAspecto(m: Estado): void {
        if (g.aspecto) g.aspecto(m)
        else {
            image.setPalette(ValoresJuego.PALETA)
            scene.setBackgroundColor(ValoresJuego.COLOR_FONDO)
        }
    }

    function trasArranque(): void {
        if (Nucleo.INTRO) iniciarIntro()
        else mostrarTitulo(true)
    }

    function tieneIntro(): boolean { return !!g.escenasIntro && g.escenasIntro.length > 0 }

    function iniciarIntro(): void {
        introMs = 0
        if (tieneIntro()) for (const s of g.escenasIntro) introMs += s.ms
        tiempoCine = tieneIntro() ? Math.min(Nucleo.INTRO_INICIO_MS, introMs) : 0
        cineUltimo = game.runtime()
        for (let i = 0; i < 2; i++) { claveLinea[i] = ""; largoLinea[i] = 0 }
        prepararEstudio()
        if (tieneIntro()) {
            if (g.alIniciarIntro) g.alIniciarIntro()
            Sonido.iniciarPartitura(g.partituraIntro)
            entrarEn(Estado.Intro)
        } else iniciarEstudio()
    }

    function iniciarEstudio(): void {
        tiempoCine = introMs
        if (g.alDetenerIntro) g.alDetenerIntro()
        ponerAspecto(Estado.Estudio)              // el aspecto del juego se pone igual (su propia preparación) ...
        image.setPalette(PALETA_ESTUDIO)          // ... y luego la paleta del estudio; mostrarTitulo pone la del título
        scene.setBackgroundColor(E_TINTA)
        Sonido.sintoniaEstudio()
        entrarEn(Estado.Estudio)
    }

    // Título. conRotulo = animación del rótulo, sintonía y menú tras Nucleo.TITULO_ENTRADA_MS.
    function mostrarTitulo(conRotulo: boolean): void {
        ponerAspecto(Estado.Titulo)
        Pantalla.vaciar()
        if (conRotulo) {
            eleccionTitulo = 0
            tituloCaducado = true
            relojTitulo = 0
            entradaTituloPendiente = true
            if (g.alEmpezarTitulo) g.alEmpezarTitulo()
            Sonido.tocarMotivoTitulo(g.motivoTitulo, g.pulsoTituloMs)
        } else entradaTituloPendiente = false
        entrarEn(Estado.Titulo)
    }

    function iniciarTutorial(): void {
        if (!g.tutorial) { mostrarTitulo(false); return }
        Pantalla.vaciar()
        if (g.aspecto) g.aspecto(Estado.Tutorial)
        Tutorial.iniciar(g.tutorial)
        entrarEn(Estado.Tutorial)
    }

    // Escribe «#volume» al cerrar el menú de pausa, solo si cambió el escalón de volumen.
    function cerrarPausa(): void {
        if (Sonido.escalon() != volumenPausa) {
            Memoria.escribirVolumen(Sonido.valorVolumen())
            volumenPausa = Sonido.escalon()
        }
    }

    // Pausa -> Reiniciar o Al título durante el juego: guardar lo que ha logrado la partida, pedir las iniciales si
    // entra en los 5 mejores, y luego hacer lo elegido.
    function salirDelJuego(despues: number): void {
        const r = g.alSalir ? g.alSalir() : null
        if (!r || !(r.puntos > 0)) { if (g.alSalir) Memoria.guardar() } // campos del juego, solo si cambiaron
        else {
            if (r.cuenta === false) {
                Memoria.guardar()
                desenlace = null
            } else {
                desenlace = Memoria.apuntarResultado(r.puntos, r.extra)
                if (desenlace.puesto >= 0) {
                    trasIniciales = despues
                    entrarEn(Estado.Iniciales)
                    return
                }
            }
        }
        trasSalir(despues)
    }

    function trasSalir(despues: number): void {
        if (despues == TRAS_REINICIO) jugar(valorJuego)
        else if (despues == TRAS_TITULO) mostrarTitulo(true)
        else entrarEn(Estado.FinPartida)
    }

    function hacerImagen(): void {
        const ahora = game.runtime()
        const dt = Math.min(Nucleo.MAX_TIEMPO_IMAGEN_MS, Math.max(0, ahora - ultimaImagen)); ultimaImagen = ahora
        actualizar(dt, Botones.leer())
    }

    function actualizar(dt: number, i: Botones.EstadoBotones): void {
        tiempoEnEstado += dt
        ultimoTiempoImagen = dt
        imagenes++
        relojImagenes += dt
        if (relojImagenes >= 1000) { imagenesPorSegundo = imagenes; imagenes = 0; relojImagenes -= 1000 }
        // los carteles se quedan quietos mientras se ve el menú de pausa
        if (estado != Estado.Pausa) Pantalla.actualizar(dt)
        if (estado == Estado.Titulo || estado == Estado.PreguntaTutorial
            || estado == Estado.Records || estado == Estado.Pagina) relojTitulo += dt

        switch (estado) {
            case Estado.Arranque:
                break
            case Estado.Intro:
                if (actualizarCine(i.pulsados)) {
                    Sonido.detenerTodo()
                    iniciarEstudio()
                }
                break
            case Estado.Estudio:
                if (actualizarCine(i.pulsados)) {
                    Sonido.detenerTodo()
                    mostrarTitulo(true)
                }
                break
            case Estado.Titulo: {
                if (entradaTituloPendiente) {
                    if (relojTitulo < Nucleo.TITULO_ENTRADA_MS) break
                    entradaTituloPendiente = false
                    if (!tutorialOfrecido && g.tutorial) {
                        tutorialOfrecido = true
                        entrarEn(Estado.PreguntaTutorial)
                        break
                    }
                }
                const k = actualizarMenuTitulo(i)
                if (k >= 0) {
                    const elemento = g.menu[k]
                    if (elemento.accion == ACCION_JUGAR) jugar(elemento.valor === undefined ? 0 : elemento.valor)
                    else if (elemento.accion == ACCION_TUTORIAL) iniciarTutorial()
                    else if (elemento.accion == ACCION_RECORDS) entrarEn(Estado.Records)
                    else if (elemento.accion == ACCION_INTRO) { if (Nucleo.INTRO) iniciarIntro() }
                    else if (elemento.accion == ACCION_PAGINA && g.paginas
                        && elemento.valor !== undefined && elemento.valor < g.paginas.length) {
                        pagina(elemento.valor)
                    }
                }
                break
            }
            case Estado.PreguntaTutorial:
                if (estaPulsado(i, Botones.A)) { Sonido.tocar(Sonido.MENU_OK); iniciarTutorial() }
                else if (estaPulsado(i, Botones.B)) { Sonido.tocar(Sonido.MENU_VOLVER); mostrarTitulo(false) }
                break
            case Estado.Tutorial: {
                if (estaPulsado(i, Botones.MENU)) { entrarEn(Estado.Pausa); break }
                const e = Tutorial.actualizar(dt, i)
                if (e == Tutorial.Suceso.Terminado) jugar(0)
                else if (e == Tutorial.Suceso.Cancelado) mostrarTitulo(true)
                break
            }
            case Estado.Jugando:
                if (estaPulsado(i, Botones.MENU)) { entrarEn(Estado.Pausa); break }
                g.alActualizarJuego(dt, i)
                break
            case Estado.Pausa: {
                const a = actualizarPausa(i)
                if (a == PAUSA_SEGUIR) {
                    cerrarPausa()
                    const volver = estadoAntesPausa
                    entrarEn(volver)
                    if (g.alReanudarJuego) g.alReanudarJuego()  // vuelta a Jugando o Tutorial (pareja de la pausa)
                    ultimaImagen = game.runtime()
                } else if (a == PAUSA_REINICIAR) {
                    cerrarPausa()
                    salirDelJuego(TRAS_REINICIO)                   // Reiniciar solo existe durante el juego
                } else if (a == PAUSA_TITULO) {
                    cerrarPausa()
                    if (estadoAntesPausa == Estado.Tutorial) {
                        Tutorial.detener()
                        mostrarTitulo(true)
                    } else salirDelJuego(TRAS_TITULO)
                }
                break
            }
            case Estado.Iniciales: {
                if (tiempoEnEstado <= Nucleo.FIN_BLOQUEO_MS) break
                const s = actualizarIniciales(i)
                if (s) {
                    if (desenlace) Memoria.ponerIniciales(desenlace.puesto, s)
                    trasSalir(trasIniciales)
                }
                break
            }
            case Estado.FinPartida:
                if (tiempoEnEstado > Nucleo.FIN_BLOQUEO_MS && estaPulsado(i, Botones.A)) jugar(valorJuego)
                else if (tiempoEnEstado > Nucleo.FIN_BLOQUEO_MS && estaPulsado(i, Botones.B)) mostrarTitulo(true)
                break
            case Estado.Records:
                if (estaPulsado(i, Botones.A) || estaPulsado(i, Botones.B)) {
                    Sonido.tocar(Sonido.MENU_VOLVER); mostrarTitulo(false)
                }
                break
            case Estado.Pagina:
                if (g.paginas[numeroPagina].alActualizar(i) && estado == Estado.Pagina) mostrarTitulo(false)
                break
        }
    }

    function dibujar(): void {
        switch (estado) {
            case Estado.Intro:
            case Estado.Estudio:
                dibujarCine()
                break
            case Estado.Titulo:
                g.alDibujarTitulo(relojTitulo, !entradaTituloPendiente)
                if (!entradaTituloPendiente) dibujarMenuTitulo()
                break
            case Estado.PreguntaTutorial:
                g.alDibujarTitulo(relojTitulo, false)
                // debajo de un rótulo de dos líneas (dibujarRotulo desde y 8..12 termina como mucho en y 44)
                Pantalla.dibujarRecuadro(8, 46, 152, 106)
                Pantalla.imprimirCentrado(Textos.texto("TUT_Q"), 56, ValoresJuego.COLOR_ACENTO)
                Pantalla.superficie().fillRect(20, 67, 120, 1, ValoresJuego.COLOR_MARCO)
                Pantalla.imprimirCentrado(Textos.texto("TUT_YES"), 74, ValoresJuego.COLOR_TEXTO)
                Pantalla.imprimirCentrado(Textos.texto("TUT_NO"), 88, ValoresJuego.COLOR_APAGADO)
                break
            case Estado.Records:
                g.alDibujarTitulo(relojTitulo, false)
                dibujarRecords()
                break
            case Estado.Pagina:
                g.alDibujarTitulo(relojTitulo, false)
                g.paginas[numeroPagina].alDibujar()
                break
            case Estado.Tutorial:
                Tutorial.dibujar()
                break
            case Estado.Jugando:
                g.alDibujarJuego()
                break
            case Estado.Pausa:
                if (estadoAntesPausa == Estado.Tutorial) Tutorial.dibujar()
                else g.alDibujarJuego()
                dibujarPausa()
                break
            case Estado.Iniciales:
                g.alDibujarJuego()
                dibujarIniciales()
                break
            case Estado.FinPartida:
                g.alDibujarJuego()
                dibujarFin(Math.idiv(tiempoEnEstado, 500) % 2 == 0)
                break
            default:
                break
        }
        if (Nucleo.DIAGNOSTICO) Pantalla.dibujarDiagnostico(imagenesPorSegundo, ultimoTiempoImagen, estado,
            g.objetosPrueba ? g.objetosPrueba() : 0)
    }

    // Nucleo.PRUEBA_ESTADO_INICIAL: saltar directo a un estado para probarlo solo.
    function saltarAEstado(m: number): void {
        tutorialOfrecido = true
        switch (m) {
            case Estado.Intro: case Estado.Estudio: iniciarIntro(); if (m == Estado.Estudio) iniciarEstudio(); break
            case Estado.Titulo: mostrarTitulo(false); break
            case Estado.PreguntaTutorial: mostrarTitulo(false); entrarEn(Estado.PreguntaTutorial); break
            case Estado.Tutorial: iniciarTutorial(); break
            case Estado.Jugando: jugar(0); break
            case Estado.Pausa: jugar(0); entrarEn(Estado.Pausa); break
            case Estado.Iniciales:
                jugar(0)
                desenlace = { nuevoRecord: true, puesto: 0, puntos: 123, extra: 0 }
                entrarEn(Estado.Iniciales)
                break
            case Estado.FinPartida:
                jugar(0)
                desenlace = { nuevoRecord: false, puesto: -1, puntos: 42, extra: 0 }
                entrarEn(Estado.FinPartida)
                break
            case Estado.Records: mostrarTitulo(false); entrarEn(Estado.Records); break
            default: trasArranque(); break
        }
    }

    // ================================================================================== intro y tarjeta del estudio

    let introMs = 0
    let tiempoCine = 0                  // línea de tiempo de intro y estudio en ms (la tarjeta empieza en introMs)
    let cineUltimo = 0
    const claveLinea = ["", ""]
    const largoLinea = [0, 0]
    const textoLinea = ["", ""]
    // letras de la tarjeta del estudio, calculadas una vez
    let estudioListo = false
    const letras1: string[] = []
    const letras2: string[] = []
    const letraX1: number[] = []
    const letraX2: number[] = []
    let estudioX1 = 0, estudioX2 = 0

    function prepararEstudio(): void {
        if (estudioListo) return
        estudioListo = true
        const n1 = Textos.NOMBRE_ESTUDIO_1, n2 = Textos.NOMBRE_ESTUDIO_2
        for (let i = 0; i < n1.length; i++) {
            letras1.push(n1.charAt(i))
            letraX1.push(Pantalla.anchoGrande(n1.substr(0, i + 1), 2) - Pantalla.anchoGrande(letras1[i], 2))
        }
        for (let i = 0; i < n2.length; i++) {
            letras2.push(n2.charAt(i))
            letraX2.push(Pantalla.anchoGrande(n2.substr(0, i + 1), 2) - Pantalla.anchoGrande(letras2[i], 2))
        }
        estudioX1 = (160 - Pantalla.anchoGrande(n1, 2)) >> 1
        estudioX2 = (160 - Pantalla.anchoGrande(n2, 2)) >> 1
    }

    // Tiempo de la intro en ms (para escenas del juego que lo necesitan fuera de alDibujar).
    export function tiempoIntro(): number { return tiempoCine }

    // true = esta parte terminó (intro -> tarjeta del estudio, tarjeta -> título). La línea de tiempo sigue al reloj de
    // verdad (game.runtime(), con saltos de como mucho Nucleo.INTRO_MAX_SALTO_MS) y no al tiempo de imagen, limitado
    // a 50 ms: así la intro dura siempre lo mismo y va a la par con la partitura, aunque el aparato pierda imágenes.
    function actualizarCine(bitsPulsados: number): boolean {
        const ahora = game.runtime()
        let salto = ahora - cineUltimo
        cineUltimo = ahora
        if (salto < 0) salto = 0
        if (salto > Nucleo.INTRO_MAX_SALTO_MS) salto = Nucleo.INTRO_MAX_SALTO_MS
        tiempoCine += salto
        const omitir = (bitsPulsados & (Botones.A | Botones.B)) != 0
        if (estado == Estado.Intro) {
            if (omitir && tiempoCine >= Nucleo.OMITIR_DESDE_MS) return true
            Sonido.actualizarPartitura(tiempoCine)
            return tiempoCine >= introMs
        }
        const st = tiempoCine - introMs
        if (omitir && st >= Nucleo.ESTUDIO_OMITIR_MS) return true
        return st >= Nucleo.ESTUDIO_MS
    }

    function dibujarCine(): void {
        if (estado == Estado.Intro) {
            let s0 = 0
            for (let k = 0; k < g.escenasIntro.length; k++) {
                const sc = g.escenasIntro[k]
                if (tiempoCine < s0 + sc.ms || k == g.escenasIntro.length - 1) {
                    sc.alDibujar(tiempoCine, tiempoCine - s0)
                    dibujarSubtitulo(sc, s0)
                    break
                }
                s0 += sc.ms
            }
        } else dibujarEstudio(tiempoCine - introMs)
        dibujarFranjas()
    }

    // texto a máquina (1 letra cada Nucleo.TECLEO_MS_POR_LETRA), guardado por línea (ningún texto nuevo por imagen)
    function tecleado(numLinea: number, clave: string, inicioMs: number): string {
        const completo = Textos.texto(clave)
        const n = Math.idiv(tiempoCine - inicioMs, Nucleo.TECLEO_MS_POR_LETRA) + 1
        if (n >= completo.length) return completo
        if (n <= 0) return ""
        if (claveLinea[numLinea] != clave || largoLinea[numLinea] != n) {
            claveLinea[numLinea] = clave
            largoLinea[numLinea] = n
            textoLinea[numLinea] = completo.substr(0, n)
        }
        return textoLinea[numLinea]
    }

    // se centra con el texto entero, así la máquina escribe de izquierda a derecha
    function imprimirTecleado(numLinea: number, clave: string, inicioMs: number, y: number, color: number): void {
        const completo = Textos.texto(clave)
        const s = tecleado(numLinea, clave, inicioMs)
        if (s.length == 0) return
        Pantalla.superficie().print(s, (160 - completo.length * 6) >> 1, y, color, image.font8)
    }

    // Franja de subtítulos de una escena: sube desde y 108 (una línea: hasta 92, dos líneas: hasta 86) y se teclea.
    function dibujarSubtitulo(sc: Escena, s0: number): void {
        if (!sc.linea) return
        const t0 = s0 + (sc.lineaMs === undefined ? 0 : sc.lineaMs)
        if (tiempoCine < t0) return
        const dos = !!sc.linea2
        const arriba = dos ? 86 : 92
        const y0 = Animacion.mezclar(108, arriba,
            Animacion.suaveFinal(Animacion.avance(tiempoCine, t0, t0 + Nucleo.SUBTITULO_DESLIZAR_MS)))
        Pantalla.superficie().fillRect(0, y0, 160, 108 - y0, ValoresJuego.COLOR_FONDO)
        const inicio = t0 + Nucleo.SUBTITULO_DESLIZAR_MS
        if (tiempoCine < inicio) return
        imprimirTecleado(0, sc.linea, inicio, dos ? 87 : 96, ValoresJuego.COLOR_TEXTO)
        const desde2 = s0 + (sc.linea2Ms === undefined ? 1000 : sc.linea2Ms)
        if (dos && tiempoCine >= desde2) imprimirTecleado(1, sc.linea2, desde2, 97, ValoresJuego.COLOR_TEXTO)
    }

    // Franjas negras, aviso de saltar (solo mientras A o B saltan de verdad) y barra de progreso sobre la intro y la
    // tarjeta del estudio. Colores: los papeles del juego en la intro, números fijos del estudio en la tarjeta.
    function dibujarFranjas(): void {
        const estudio = estado == Estado.Estudio
        const tinta = estudio ? E_TINTA : ValoresJuego.COLOR_FONDO
        const texto = estudio ? E_BLANCO : ValoresJuego.COLOR_TEXTO
        Pantalla.superficie().fillRect(0, 0, 160, 12, tinta)
        Pantalla.superficie().fillRect(0, 108, 160, 12, tinta)
        const st = tiempoCine - introMs
        if ((estado == Estado.Intro && tiempoCine >= Nucleo.OMITIR_DESDE_MS)
            || (estudio && st >= Nucleo.ESTUDIO_OMITIR_MS)) {
            const omitir = Textos.texto("SKIP")
            Pantalla.imprimirAuto(omitir, (160 - omitir.length * 6) >> 1, 109, texto)
        }
        // barra de progreso en y 118: un aviso en font8 (con tilde, y 109..115) queda a 2 píxeles
        const total = introMs + Nucleo.ESTUDIO_MS
        Pantalla.superficie().fillRect(12, 118, 136, 1, estudio ? E_GRIS : ValoresJuego.COLOR_MARCO)
        Pantalla.superficie().fillRect(12, 118, Math.idiv(136 * Math.min(tiempoCine, total), total), 1, texto)
    }

    // ================================================================================== figura del Calliope Hacker
    // El Calliope Hacker sale en cada juego, como mínimo en la intro. Dibujo de 64 x 40 píxeles: figura con
    // capucha vista de espaldas en el escritorio, monitor con código, Calliope mini (estrella, LED en forma de
    // corazón) y GameKit, silla y zapatillas turquesa, gato dormido y mochila turquesa. Se dibuja con los números
    // fijos de PALETA_ESTUDIO; un juego que muestra la figura en otro sitio pone él mismo esa paleta (o cambia los
    // números por sus propios colores).
    // Números: 0 transparente, 1 blanco, 2 amarillo, 3 turquesa, 4 turquesa oscuro, 5 azul claro, 6 azul, 7 rojo,
    // 8 madera, 9 madera oscura, 10 gris claro, 11 gris, 12 pared iluminada, 13 sudadera negra, 14 piel, 15 tinta.
    export const PALETA_ESTUDIO = hex`000000ffffffffd23f2ee6d613998f7fd4ff2f6fe0ef3b45c58a4c7a4a26a7b0c6565d782b396607070be8a07a1a2038`
    export const HACKER = img`
        . . . . . . . . . . . . . . . . d d d d d . . . . . . . . . . . . . . . c . . . . . . . . . . . . . . . . . . . . . . . . . . .
        . . . . . . . . . . . . . . d d d d d d d 5 . . . . . c . c . b b b b b b b b b b b b b b b b b b b b b b . . . . . . . . . . .
        . . . . . . . . . . . . . d b b d d d d d d 5 . c . c . c . c d d d d d d d d d d d d d d d d d d d d d d . . . . . . . . . . .
        . . . . . . . . . . . . d b d d d d d d d d d 5 . c . c c c c d d f f f f f f f f f f f f f f f f f f d d . . . . . . . . . . .
        . . . . . . . . . . . . d b d d d d d d d d d 5 c c c c c c c d d f 5 5 5 5 5 5 f f f f f f f f f f f d d . c . . . . . . . . .
        . . . . . . . . . . . d b d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c . c . . . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f 2 2 2 2 2 2 2 2 2 f f f f f f d d . c . c . . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c c c . c . . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f 3 3 3 3 3 f f f f f f f f f f d d c c c c . c . . . . .
        . . . . . . . . . . . d d d d d d d d d d d d d 5 c c c c c c d d f f f f f f f f f f f f f f f f f f d d c c 2 2 c . c 2 2 . .
        . . . . . . . . . . . b d d d d d d d d d d d d 5 c c c c c c d d f f f f f 7 7 7 7 7 7 7 7 f f f f f d d c c 2 6 6 6 6 6 2 . .
        . . . . . . . . . . d d b d d d d d d d d d d d d 5 c c c c c d d f f f f f f f f f f f f f f f f f f d d c 6 6 6 6 6 6 6 6 6 .
        . . . . . . . . . d d d d b b d d d d d d d d d d d 5 c c c c d d f f f 5 5 5 5 5 5 5 5 5 5 5 f f f f d d 2 6 6 6 7 6 7 6 6 6 2
        . . . . . . d d d d d d d d d b b b b d d d d d d d d 5 c c c d d f f f f f f f f f f f f f f f f f f d d 2 6 6 6 7 7 7 6 6 6 2
        . . . . . d 3 3 3 3 3 3 d d d d d d d d d d d d d d d d 5 c c d d f 6 6 6 6 f f f f f f f f f f f f f d d c 6 6 6 6 7 6 6 6 6 .
        . . . . d 3 3 3 3 3 3 3 3 d d d d d d d d d d d d d d d d 5 c d d d d d d d d d d d d d d d d d d d d d d c c 2 6 6 6 6 6 2 . c
        . . . . d 3 3 3 3 3 3 3 4 d d d d d d d d d d d d b d d d d 5 d d d d d d d d d d d d d d d d d d d d d d c c 2 2 c d c 2 2 c .
        . . . . d 3 3 3 3 3 3 3 4 d d d d d d d d d d d d d b d d d d 5 c c c c c c c c c b b b c c c c c c c c c c c c c c c c . c . .
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d b d d d d d e e c c c b b b b b b b b b c c c c c c c c c c c c . c . c .
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d b d d d d e e d d d 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d d 6 b 5 b 3 b 7 b d 8 8 8 8 8 8 8 8 8 8 d d d d d d d d d d d d 8 8 8 8
        . . . . d 4 3 3 3 3 3 3 4 d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d d 1 d d a b a d 7 d 7 d d 8 8 8
        . . . . d 4 4 3 3 3 3 4 4 d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d 1 1 1 d d d d d 7 d 7 d d 8 8 8
        . . . . d 4 4 3 3 3 3 4 4 d d d d d d d d d d d d d d d d 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 d 1 d d d d d d d d d d 8 8 8 8
        . . . . . d 4 4 3 3 4 4 d d d d d d d d d d d d d d d d d d d d 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . . d 4 4 4 4 4 4 4 d d d d d d d d d d d d d d d d d d d d b 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . . . . d 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 d d d d d d d d d d d d c c c c c c c c c c c b b c c . c . c . c . . b a a a a a a
        . . . . . . . d d d d d d d d d d d d d d d d d d d d d d d d d d d c c c c c c c c c c c b b c . c . c . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d . d d d d d . c d d d d d b . c . c . c . c . c . c b b . c . . . . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d . d d d d d . . c d d d d b c . c . c . c . c . c . b b . . 4 3 3 3 4 . . . b a b b b b a
        . . . . . . . . . . . . . . . . . d d . d d d d d . . . d d d d b . . . c . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        . . . . . . . . . . . . . . . . . d d 3 3 3 3 3 3 3 . . d d d d b . . . . . . . . . . . . b b . 4 3 d d d 3 4 . . b a a a a a a
        . . d . . . d . . . . . . . . . . d d 3 1 3 3 3 3 3 . . d d d d b . . . . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        . . d d . d d . . . . . . . . . . d d 1 1 1 1 1 1 1 . . d d d d b . . . . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a b b b b a
        . d 1 1 1 1 1 d 1 1 . . . . . . . d d . . . . . . . . 3 3 3 3 3 3 3 3 . . . . . . . . . . b b . 4 3 b b b 3 4 . . b a a a a a a
        . 1 1 d 1 1 1 1 1 1 1 d d d d d d d d d d d d d d . 3 3 1 3 3 3 3 3 3 3 . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        d 1 1 1 1 1 1 d d 1 1 . . . . d d . . . . . . d d . 1 1 1 1 1 1 1 1 1 1 . . . . . . . . . b b . 4 3 3 3 3 3 4 . . b a a a a a a
        4 3 3 3 3 3 3 3 3 3 4 . . . . b b . . . . . . b b . . . . . . . . . . . . . . . . . . . . b b . . 4 4 4 4 4 . . . b a b b b b a
        . 4 4 4 4 4 4 4 4 4 . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . b a a a a a a
        . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . b a a a a a a
    `
    // Dibuja HACKER con la esquina de arriba a la izquierda en (x, y); la paleta la pone quien llama.
    export function dibujarHacker(x: number, y: number): void {
        Pantalla.superficie().drawTransparentImage(HACKER, x, y)
    }

    const E_BLANCO = 1, E_AMARILLO = 2, E_TURQUESA = 3, E_TURQUESA_OSCURO = 4,
        E_AZUL = 6, E_GRIS = 11, E_NEGRO = 13, E_TINTA = 15
    const HX = 48, HY = 14                         // figura en la tarjeta (64 x 40, y 14..53, rótulo desde y 56)

    // Tarjeta del estudio (tiempos contados desde el inicio de la tarjeta st). Paleta fija del estudio.
    // 0-500 ms: la figura sube desde abajo; el monitor está oscuro hasta 600 ms, destella en blanco (solo la pantalla)
    // y desde 680 ms se teclea una y otra vez el código de HACKER (cursor 30 ms por columna, 6 líneas x 18 columnas,
    // luego 360 ms completo); los LED del corazón del Calliope mini se apagan fila a fila en pasos de 128 ms
    // (cuatro estados). Las dos cosas siguen hasta que acaba la tarjeta: nunca hay una imagen quieta (dos imágenes
    // con 200-300 ms de distancia siempre son distintas).
    function dibujarEstudio(st: number): void {
        const s = Pantalla.superficie()
        s.fillRect(0, 12, 160, 96, E_TINTA)
        dibujarHacker(HX, HY)
        if (st < 680) s.fillRect(HX + 33, HY + 3, 18, 12, st < 600 ? E_NEGRO : E_BLANCO)
        else {
            const p = Math.idiv(st - 680, 30) % 120
            if (p < 108) {
                const ln = Math.idiv(p, 18), columna = p % 18
                s.fillRect(HX + 33 + columna, HY + 4 + 2 * ln, 18 - columna, 1, E_TINTA)
                s.fillRect(HX + 33, HY + 5 + 2 * ln, 18, 10 - 2 * ln, E_TINTA)
            }
        }
        const b = (st >> 7) & 3
        if (b > 0) s.fillRect(HX + 57, HY + 12, 3, b ^ (b >> 1), E_AZUL)
        const oculto = Animacion.mezclar(40, 0, Animacion.suaveFinal(Animacion.avance(st, 0, 500)))
        if (oculto > 0) s.fillRect(HX, HY, 64, oculto, E_TINTA)
        // CALLIOPE entra volando desde arriba, HACKER desde abajo, letra a letra (65 ms de distancia)
        for (let i = 0; i < letras1.length; i++) {
            const t0 = 300 + i * 65
            if (st < t0) break
            const y = Animacion.mezclar(-16, 56, Animacion.suaveFinal(Animacion.avance(st, t0, t0 + 380)))
            Pantalla.imprimirGrande(letras1[i], estudioX1 + letraX1[i], y, 2, E_BLANCO, E_TURQUESA_OSCURO)
        }
        for (let i = 0; i < letras2.length; i++) {
            const t0 = 650 + i * 65
            if (st < t0) break
            const y = Animacion.mezclar(124, 72, Animacion.suaveFinal(Animacion.avance(st, t0, t0 + 380)))
            Pantalla.imprimirGrande(letras2[i], estudioX2 + letraX2[i], y, 2, E_BLANCO, E_TURQUESA_OSCURO)
        }
        // dos líneas de chispas barren una vez el rótulo
        dibujarBrillo(st, 1600, 600, 24, 136, 53)
        dibujarBrillo(st, 1900, 600, 136, 24, 69)
        // línea y PRESENTA (una palabra de 11 letras está completa a los 1,4 s, antes de que A o B puedan dejar la
        // tarjeta a los 1,5 s)
        if (st >= 900) {
            const w = Animacion.mezclar(0, 60, Animacion.suaveFinal(Animacion.avance(st, 900, 1200)))
            s.fillRect(80 - (w >> 1), 88, w, 1, E_TURQUESA)
        }
        if (st >= 1000) imprimirTecleado(0, "PRESENTS", introMs + 1000, 92, E_AMARILLO)
        // el iris se cierra
        if (st >= Nucleo.ESTUDIO_MS - 700)
            Animacion.dibujarIris(80, 60, Animacion.mezclar(110, 0,
                Animacion.suaveInicio(Animacion.avance(st, Nucleo.ESTUDIO_MS - 700, Nucleo.ESTUDIO_MS))), E_TINTA)
    }

    function dibujarBrillo(st: number, t0: number, duracion: number, x0: number, x1: number, y: number): void {
        if (st < t0 || st >= t0 + duracion) return
        const x = Animacion.mezclar(x0, x1, Animacion.suaveAmbos(Animacion.avance(st, t0, t0 + duracion)))
        Pantalla.superficie().drawLine(x, y, x + 5, y + 18, E_BLANCO)
        Pantalla.superficie().drawLine(x + 1, y, x + 6, y + 18, E_AMARILLO)
        Pantalla.superficie().drawLine(x - 2, y - 1, x + 2, y - 1, E_BLANCO)
        Pantalla.superficie().drawLine(x, y - 3, x, y + 1, E_BLANCO)
    }

    // ================================================================================== rótulo del título

    // Rótulo del título para alDibujarTitulo: ValoresJuego.TITULO en letra grande, una palabra por línea (máx. 2
    // líneas; un «|» en el título pone el salto de línea a mano), centrado entre x0 y x1 (normalmente todo el
    // ancho 0..160), escala 2 si una línea cabe en x1 - x0 - 4 píxeles, si no escala 1; cae desde arriba en
    // 600 ms con un pequeño rebote, y un brillo lo barre una vez.
    // y0 = borde de arriba de la línea 1 (a escala 2, la línea 2 empieza en y0 + 17). Devuelve la y de abajo.
    let lineasRotulo: string[] = null
    export function dibujarRotulo(tt: number, y0: number, color: number, sombra: number,
        colorBrillo: number, x0: number = 0, x1: number = 160): number {
        if (!lineasRotulo) {
            lineasRotulo = []
            const palabras = ValoresJuego.TITULO.split(ValoresJuego.TITULO.indexOf("|") >= 0 ? "|" : " ")
            if (palabras.length <= 2) for (const w of palabras) lineasRotulo.push(w)
            else {
                const mitad = Math.idiv(palabras.length + 1, 2)
                let a = "", b = ""
                for (let k = 0; k < palabras.length; k++) {
                    if (k < mitad) a += (a.length ? " " : "") + palabras[k]
                    else b += (b.length ? " " : "") + palabras[k]
                }
                lineasRotulo.push(a); lineasRotulo.push(b)
            }
        }
        let desfase = 0
        if (tt < 600)
            desfase = Animacion.mezclar(-34, 0, Animacion.suaveFinal(Animacion.avance(tt, 0, 600)))
        else if (tt < 760) desfase = -Math.idiv(Animacion.triangulo(tt - 600, 160) * 2, 1000)
        let y = y0, hueco = 0
        for (const s of lineasRotulo) {
            const sc = Pantalla.anchoGrande(s, 2) <= x1 - x0 - 4 ? 2 : 1
            y += hueco                                 // dos líneas: >= 2 píxeles entre la sombra y la línea siguiente
            Pantalla.imprimirGrande(s, (x0 + x1 - Pantalla.anchoGrande(s, sc)) >> 1, y + desfase, sc, color, sombra)
            y += sc * 8
            hueco = 3 - sc                             // la sombra acaba en 7 * sc + 1: así quedan 2 píxeles libres
        }
        if (tt >= 800 && tt < 1300) {
            const gx = Animacion.mezclar(x0 + Math.idiv(30 * (x1 - x0), 160), x1 - Math.idiv(34 * (x1 - x0), 160),
                Animacion.suaveAmbos(Animacion.avance(tt, 800, 1300)))
            Pantalla.superficie().drawLine(gx, y0 - 1, gx + 6, y - 1, colorBrillo)
            Pantalla.superficie().drawLine(gx + 1, y0 - 1, gx + 7, y - 1, ValoresJuego.COLOR_TEXTO)
        }
        return y
    }

    // ================================================================================== menú del título

    let eleccionTitulo = 0
    let tituloMs = 0
    let ultimoTiempoTitulo = 0
    let tituloCaducado = true
    let tituloRecord = -1, tituloIniciales = "", tituloTexto = ""
    let menuMedido = false, menuX = 14
    // Dos columnas (6..8 opciones), hasta 11 letras de font8 cada una (66 píxeles). Ficha = x-2 .. x+6*largo; flecha
    // «>» de la opción elegida: 5 píxeles desde x-8 (x-7 al balancearse), sombra 1 píxel más a la derecha. Izquierda
    // x 10: flecha 2..6, ficha 8..76. Derecha x 90: flecha 82..86 o 83..87, es decir 5 o 6 píxeles libres junto a una
    // ficha izquierda de 11 letras; ficha 88..156 (dentro de 159). Todo el bloque 2..156 queda centrado en la pantalla.
    const MENU_X_IZQUIERDA = 10, MENU_X_DERECHA = 90

    function dosColumnas(): boolean { return g.menu.length > 5 }

    // Devuelve el número de la opción elegida, o -1.
    function actualizarMenuTitulo(i: Botones.EstadoBotones): number {
        const n = g.menu.length
        if (n == 0) return -1
        let opcion = eleccionTitulo
        if (!dosColumnas()) {
            if (estaPulsado(i, Botones.U)) opcion = (opcion + n - 1) % n
            if (estaPulsado(i, Botones.D)) opcion = (opcion + 1) % n
        } else {
            let columna = opcion >> 2, fila = opcion & 3
            const filas = columna == 0 ? Math.min(4, n) : n - 4
            if (estaPulsado(i, Botones.U)) fila = (fila + filas - 1) % filas
            if (estaPulsado(i, Botones.D)) fila = (fila + 1) % filas
            if (estaPulsado(i, Botones.L) || estaPulsado(i, Botones.R)) {
                columna = 1 - columna
                const r2 = columna == 0 ? Math.min(4, n) : n - 4
                if (fila >= r2) fila = r2 - 1
            }
            opcion = columna * 4 + fila
        }
        if (opcion != eleccionTitulo) { eleccionTitulo = opcion; tituloMs = 0; Sonido.tocar(Sonido.MENU_MOVER) }
        if (estaPulsado(i, Botones.A)) { Sonido.tocar(Sonido.MENU_OK); return eleccionTitulo }
        return -1
    }

    function renovarTextoTitulo(): void {
        if (g.lineaTitulo) {
            if (!tituloCaducado) return
            tituloCaducado = false
            tituloTexto = g.lineaTitulo()
            return
        }
        const iniciales = Memoria.tabla.length > 0 ? Memoria.tabla[0].iniciales : ""
        if (!tituloCaducado && tituloRecord == Memoria.record && tituloIniciales == iniciales) return
        tituloCaducado = false
        tituloRecord = Memoria.record
        tituloIniciales = iniciales
        tituloTexto = Memoria.record > 0
            ? Textos.texto("BEST") + " " + Memoria.record + (iniciales.length > 0 ? " " + iniciales : "") : ""
    }

    function dibujarMenuTitulo(): void {
        renovarTextoTitulo()
        const ahora = game.runtime()
        tituloMs += Math.max(0, Math.min(50, ahora - ultimoTiempoTitulo))
        ultimoTiempoTitulo = ahora
        if (tituloTexto.length > 0)
            Pantalla.imprimirAutoConSombra(tituloTexto, Pantalla.centroX(tituloTexto), 45, ValoresJuego.COLOR_TEXTO)
        if (!menuMedido) {
            // una columna: borde izquierdo de la opción más ancha, centrado
            menuMedido = true
            let w = 0
            for (const elemento of g.menu) w = Math.max(w, Textos.texto(elemento.clave).length)
            menuX = (160 - w * Nucleo.ANCHO_LETRA) >> 1
        }
        const balanceo = Math.idiv(tituloMs, 300) % 2   // la flecha se mueve 1 píxel cada 300 ms
        const dos = dosColumnas()
        for (let k = 0; k < g.menu.length; k++) {
            const x = dos ? (k < 4 ? MENU_X_IZQUIERDA : MENU_X_DERECHA) : menuX
            const y = 56 + (dos ? (k & 3) : k) * 12
            const s = Textos.texto(g.menu[k].clave)
            // cada opción va sobre una fichita (se lee sobre una escena del título que se mueve); la elegida en el
            // color de acento
            const esElegida = k == eleccionTitulo
            Pantalla.superficie().fillRect(x - 2, y - 2, s.length * Nucleo.ANCHO_LETRA + 3, 11,
                esElegida ? ValoresJuego.COLOR_ACENTO : ValoresJuego.COLOR_FONDO)
            if (esElegida) Pantalla.imprimirConSombra(">", x - 8 + balanceo, y, ValoresJuego.COLOR_ACENTO)
            Pantalla.superficie().print(s, x, y,
                esElegida ? ValoresJuego.COLOR_TEXTO_ACENTO : ValoresJuego.COLOR_TEXTO, image.font8)
        }
    }

    // ================================================================================== pausa

    const PAUSA_NADA = 0, PAUSA_SEGUIR = 1, PAUSA_REINICIAR = 2, PAUSA_TITULO = 4
    const PAUSA_FILAS = 4, PAUSA_FILA_VOLUMEN = 2
    const PAUSA_TEXTOS_JUEGO = ["PA_RESUME", "PA_RESTART", "PA_VOLUME", "PA_QUIT"]
    const PAUSA_TEXTOS_TUTORIAL = ["PA_RESUME", "PA_TUT_QUIT", "PA_VOLUME", "PA_QUIT"]
    let eleccionPausa = 0
    let pausaEnTutorial = false

    function empezarPausa(enTutorial: boolean): void {
        eleccionPausa = 0
        pausaEnTutorial = enTutorial
    }

    function ponerVolumen(l: number): void {
        if (l < 0 || l >= Sonido.cantidadEscalones() || l == Sonido.escalon()) return
        Sonido.ponerEscalon(l)
        Sonido.tocar(Sonido.MENU_MOVER)    // muestra con el escalón nuevo
    }

    function actualizarPausa(i: Botones.EstadoBotones): number {
        if (estaPulsado(i, Botones.U)) {
            eleccionPausa = (eleccionPausa + PAUSA_FILAS - 1) % PAUSA_FILAS; Sonido.tocar(Sonido.MENU_MOVER)
        }
        if (estaPulsado(i, Botones.D)) {
            eleccionPausa = (eleccionPausa + 1) % PAUSA_FILAS; Sonido.tocar(Sonido.MENU_MOVER)
        }
        if (eleccionPausa == PAUSA_FILA_VOLUMEN) {
            if (estaPulsado(i, Botones.L)) ponerVolumen(Sonido.escalon() - 1)
            if (estaPulsado(i, Botones.R)) ponerVolumen(Sonido.escalon() + 1)
        }
        if (estaPulsado(i, Botones.B) || estaPulsado(i, Botones.MENU)) {
            Sonido.tocar(Sonido.MENU_VOLVER); return PAUSA_SEGUIR
        }
        if (estaPulsado(i, Botones.A)) {
            if (eleccionPausa == PAUSA_FILA_VOLUMEN) {
                // A recorre 0..4
                Sonido.ponerEscalon((Sonido.escalon() + 1) % Sonido.cantidadEscalones())
                Sonido.tocar(Sonido.MENU_MOVER)
                return PAUSA_NADA
            }
            Sonido.tocar(Sonido.MENU_OK)
            if (eleccionPausa == 0) return PAUSA_SEGUIR
            if (eleccionPausa == 1) return pausaEnTutorial ? PAUSA_TITULO : PAUSA_REINICIAR
            return PAUSA_TITULO
        }
        return PAUSA_NADA
    }

    function dibujarPausa(): void {
        Pantalla.dibujarRecuadro(16, 18, 144, 104)
        Pantalla.imprimirCentrado(Textos.texto("PA_TITLE"), 24, ValoresJuego.COLOR_ACENTO)
        const textosFilas = pausaEnTutorial ? PAUSA_TEXTOS_TUTORIAL : PAUSA_TEXTOS_JUEGO
        for (let k = 0; k < PAUSA_FILAS; k++) {
            const y = 36 + k * 11
            const esElegida = k == eleccionPausa
            if (esElegida) Pantalla.superficie().print(">", 22, y, ValoresJuego.COLOR_ACENTO, image.font8)
            Pantalla.superficie().print(Textos.texto(textosFilas[k]), 30, y,
                esElegida ? ValoresJuego.COLOR_ACENTO : ValoresJuego.COLOR_TEXTO, image.font8)
        }
        // volumen: 4 barras de 4 x 6 píxeles (texto = encendida, marco = apagada), escalón 0 = todas apagadas
        const vy = 36 + PAUSA_FILA_VOLUMEN * 11
        for (let b = 0; b < Sonido.cantidadEscalones() - 1; b++)
            Pantalla.superficie().fillRect(112 + b * 6, vy, 4, 6,
                b < Sonido.escalon() ? ValoresJuego.COLOR_TEXTO : ValoresJuego.COLOR_MARCO)
        if (eleccionPausa == PAUSA_FILA_VOLUMEN) {
            Pantalla.superficie().print("<", 104, vy - 1, ValoresJuego.COLOR_ACENTO, image.font5)
            Pantalla.superficie().print(">", 136, vy - 1, ValoresJuego.COLOR_ACENTO, image.font5)
        }
        const pk = Textos.texto("PA_KEYS")
        Pantalla.imprimirAuto(pk, Pantalla.centroX(pk), 93, ValoresJuego.COLOR_APAGADO)
    }

    // ================================================================================== iniciales

    // Arriba y abajo cambian la letra (de A a Z en círculo; si se mantiene, repite tras 400 ms cada 150 ms), A acepta y
    // pasa a la siguiente, B vuelve una letra. Tras la tercera A se devuelven las iniciales. Empiezan con las últimas
    // iniciales de este aparato (Memoria.ultimasIniciales) o con «AAA»: así el mismo jugador solo pulsa A tres veces.
    let letra2: image.Font = null
    const letras = [0, 0, 0]
    const textoLetras = ["A", "A", "A"]
    let posIniciales = 0
    let direccionMantenida = 0, siguienteRepeticion = 0
    let parpadeoIniciales = 0
    let infoIniciales = ""

    function letraDoble(): image.Font {
        if (!letra2) letra2 = image.scaledFont(image.font8, 2)
        return letra2
    }

    function empezarIniciales(puesto: number, puntos: number): void {
        const ultimo = Memoria.ultimasIniciales
        for (let k = 0; k < 3; k++) {
            const c = ultimo.length == 3 ? ultimo.charCodeAt(k) - 65 : 0
            letras[k] = c >= 0 && c < 26 ? c : 0
            textoLetras[k] = String.fromCharCode(65 + letras[k])
        }
        posIniciales = 0
        direccionMantenida = 0
        parpadeoIniciales = game.runtime()
        infoIniciales = "#" + (puesto + 1) + "  " + puntos
    }

    function cambiarLetra(direccion: number): void {
        letras[posIniciales] = (letras[posIniciales] + 26 + direccion) % 26
        textoLetras[posIniciales] = String.fromCharCode(65 + letras[posIniciales])
        parpadeoIniciales = game.runtime()
        Sonido.tocar(Sonido.MENU_MOVER)
    }

    function actualizarIniciales(i: Botones.EstadoBotones): string {
        const ahora = game.runtime()
        let direccion = 0
        if (estaPulsado(i, Botones.U)) {
            direccion = 1; direccionMantenida = 1; siguienteRepeticion = ahora + Nucleo.INICIALES_REPETIR_TRAS_MS
        } else if (estaPulsado(i, Botones.D)) {
            direccion = -1; direccionMantenida = -1; siguienteRepeticion = ahora + Nucleo.INICIALES_REPETIR_TRAS_MS
        } else if (direccionMantenida != 0 && (i.mantenidos & (direccionMantenida > 0 ? Botones.U : Botones.D))) {
            if (ahora >= siguienteRepeticion) {
                direccion = direccionMantenida; siguienteRepeticion = ahora + Nucleo.INICIALES_REPETIR_MS
            }
        } else direccionMantenida = 0
        if (direccion != 0) cambiarLetra(direccion)
        if (estaPulsado(i, Botones.A)) {
            Sonido.tocar(Sonido.MENU_OK)
            direccionMantenida = 0
            if (posIniciales >= 2) return textoLetras[0] + textoLetras[1] + textoLetras[2]
            posIniciales++
            parpadeoIniciales = ahora
        } else if (estaPulsado(i, Botones.B) && posIniciales > 0) {
            posIniciales--
            direccionMantenida = 0
            parpadeoIniciales = ahora
            Sonido.tocar(Sonido.MENU_VOLVER)
        }
        return null
    }

    function dibujarIniciales(): void {
        Pantalla.dibujarRecuadro(12, 28, 148, 96)
        Pantalla.imprimirCentrado(Textos.texto("INI_TITLE"), 34, ValoresJuego.COLOR_TEXTO)
        const f = letraDoble()
        const t = game.runtime() - parpadeoIniciales
        for (let k = 0; k < 3; k++) {
            const x = 56 + k * 16
            const activo = k == posIniciales
            Pantalla.superficie().drawRect(x, 50, 16, 18, activo ? ValoresJuego.COLOR_ACENTO : ValoresJuego.COLOR_MARCO)
            const c = activo ? ValoresJuego.COLOR_TEXTO
                : (k < posIniciales ? ValoresJuego.COLOR_ACENTO : ValoresJuego.COLOR_APAGADO)
            Pantalla.superficie().print(textoLetras[k], x + 2, 51, c, f)
            if (activo && Math.idiv(t, 400) % 2 == 0) {
                Pantalla.superficie().fillRect(x + 7, 46, 2, 1, ValoresJuego.COLOR_ACENTO)
                Pantalla.superficie().fillRect(x + 6, 47, 4, 1, ValoresJuego.COLOR_ACENTO)
                Pantalla.superficie().fillRect(x + 6, 69, 4, 1, ValoresJuego.COLOR_ACENTO)
                Pantalla.superficie().fillRect(x + 7, 70, 2, 1, ValoresJuego.COLOR_ACENTO)
            }
        }
        Pantalla.imprimirCentrado(infoIniciales, 74, ValoresJuego.COLOR_ACENTO, true)
        Pantalla.imprimirCentrado(Textos.texto("INI_KEYS"), 84, ValoresJuego.COLOR_APAGADO, true)
    }

    // ================================================================================== fin de partida

    let finDesenlace: Memoria.Desenlace = null
    let finLineas: string[] = []
    let finPuntos = "", finRecord = "", finPuesto = ""
    let finNuevoRecord = false

    function prepararFin(): void {
        finDesenlace = desenlace
        finLineas = g.lineasFin && desenlace ? g.lineasFin(desenlace) : []
        finPuntos = desenlace ? "" + desenlace.puntos : "0"
        const hb = recordFinGancho
        finRecord = hb < -1 ? (Memoria.record > 0 ? "" + Memoria.record : "-")
            : hb < 0 ? "" : "" + hb
        finNuevoRecord = desenlace
            && (hb < -1 ? desenlace.nuevoRecord : hb >= 0 && desenlace.puntos > hb)
        finPuesto = desenlace && desenlace.puesto >= 0 ? "" + (desenlace.puesto + 1) : ""
    }

    function dibujarFin(parpadeo: boolean): void {
        if (desenlace != finDesenlace || finPuntos.length == 0) prepararFin()
        Pantalla.dibujarRecuadro(4, 18, 156, 108)
        Pantalla.imprimirCentrado(Textos.texto("GO_TITLE"), 24, ValoresJuego.COLOR_ACENTO)
        let y = 40
        for (let k = 0; k + 1 < finLineas.length && k < 4; k += 2) {
            Pantalla.imprimirLinea(finLineas[k], finLineas[k + 1], y, 12, 148)
            y += 12
        }
        Pantalla.imprimirLinea(Textos.texto("GO_SCORE"), finPuntos, y, 12, 148)
        y += 12
        if (finNuevoRecord) {
            if (parpadeo) Pantalla.imprimirCentrado(Textos.texto("NEW_BEST"), y, ValoresJuego.COLOR_ACENTO)
            y += 12
        } else if (finRecord.length > 0) {
            Pantalla.imprimirLinea(Textos.texto("GO_BEST"), finRecord, y, 12, 148)
            y += 12
        }
        if (finPuesto.length > 0) Pantalla.imprimirLinea(Textos.texto("GO_RANK"), finPuesto, y, 12, 148)
        const textoBotones = Textos.texto("GO_KEYS")
        // font5 (5 píxeles de alto) en y 99; con font8 (8 píxeles) una línea más arriba, para no tocar el marco
        Pantalla.imprimirAuto(textoBotones, Pantalla.centroX(textoBotones),
            Pantalla.esAscii(textoBotones) ? 99 : 97, ValoresJuego.COLOR_TEXTO)
    }

    // ================================================================================== récords

    const listaPuesto: string[] = []
    const listaPuntos: string[] = []
    const listaExtra: string[] = []
    const listaIniciales: string[] = []
    let listaPartidas = -1, listaVacia = ""

    // Vuelve a montar las líneas guardadas solo cuando cambian las partidas o las iniciales de una entrada (ningún
    // texto en cada imagen).
    function renovarRecords(): void {
        let igual = listaPartidas == Memoria.partidas && listaPuesto.length == Memoria.tabla.length
        for (let k = 0; igual && k < Memoria.tabla.length; k++)
            if (listaIniciales[k] != Memoria.tabla[k].iniciales) igual = false
        if (igual) return
        listaPartidas = Memoria.partidas
        while (listaPuesto.length > 0) { listaPuesto.pop(); listaPuntos.pop(); listaExtra.pop(); listaIniciales.pop() }
        for (let k = 0; k < Memoria.tabla.length; k++) {
            const e = Memoria.tabla[k]
            listaIniciales.push(e.iniciales)
            listaPuesto.push((k + 1) + " " + e.iniciales)
            listaPuntos.push("" + e.puntos)
            listaExtra.push(g.textoExtra ? g.textoExtra(e.extra) : "")
        }
        listaVacia = Textos.rellenar("SC_EMPTY", ValoresJuego.RECORDS_MIN_PUNTOS)
    }

    function dibujarRecords(): void {
        renovarRecords()
        Pantalla.dibujarRecuadro(0, 0, 160, 120)
        Pantalla.imprimirCentrado(Textos.texto("SC_TITLE"), 6, ValoresJuego.COLOR_ACENTO)
        if (listaPuesto.length == 0) Pantalla.imprimirCentrado(listaVacia, 44, ValoresJuego.COLOR_APAGADO)
        for (let k = 0; k < listaPuesto.length; k++) {
            const y = 22 + k * 14
            const c = k == 0 ? ValoresJuego.COLOR_ACENTO : ValoresJuego.COLOR_TEXTO
            Pantalla.superficie().print(listaPuesto[k], 14, y, c, image.font8)
            Pantalla.superficie().print(listaPuntos[k], 104 - listaPuntos[k].length * Nucleo.ANCHO_LETRA,
                y, c, image.font8)
            if (listaExtra[k].length > 0)
                Pantalla.superficie().print(listaExtra[k], 148 - listaExtra[k].length * Nucleo.ANCHO_LETRA,
                    y, ValoresJuego.COLOR_APAGADO, image.font8)
        }
        Pantalla.imprimirCentrado(Textos.texto("BACK"), 108, ValoresJuego.COLOR_APAGADO, true)
    }
}
