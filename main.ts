// Aquí empieza todo: este archivo entrega a la plantilla las funciones del juego. Junto con los efectos de efectos.ts
// (Efectos.X = crearEfecto(...)), es el único archivo con órdenes fuera de funciones. La plantilla (nucleo-flujo.ts)
// lleva intro -> tarjeta del estudio con la figura del Calliope Hacker -> título -> oferta del tutorial -> menú, pausa,
// iniciales, fin de partida y récords.
//
// Ojo con la palabra «núcleo»: Nucleo.… (por ejemplo Nucleo.CICLO_MS) son los valores base de la plantilla, del archivo
// nucleo-valores.ts; los demás bloques de la plantilla tienen otros nombres (Flujo, Pantalla, Sonido …). Los nombres
// que llevan «nucleo» dentro de otra palabra (NUCLEO_MAX, dibujarNucleo, Fase.NucleoPerdido) son el núcleo del juego,
// el que defiendes de los paquetes.
//
// Valor de alIniciarJuego: 0 a 5 = sectores desde el sector max(valor, 1) (el 0 viene del final del tutorial,
// Flujo.jugar(0)); 100 = sin fin (Valores.VALOR_SIN_FIN). Juego.actualizar devuelve Suceso.Fin cuando termina la
// partida; main.ts pasa el resultado a Flujo.terminarPartida. Sin lineaTitulo (taparía la línea del récord en y 45);
// dibujarTitulo dibuja la línea de sector y oleada en y 108.

let modoPartida = ModoJuego.Sectores

Flujo.iniciar({
    catalogo: TextosJuego.catalogo,
    alArrancar: () => { Graficos.preparar(); Reglas.preparar() },
    aspecto: Graficos.aspecto,
    escenasIntro: Cine.escenasIntro, partituraIntro: Efectos.partituraIntro,
    alIniciarIntro: Cine.iniciarIntro, alDetenerIntro: Cine.detenerIntro,
    alEmpezarTitulo: Cine.empezarTitulo, alDibujarTitulo: Cine.dibujarTitulo,
    motivoTitulo: Efectos.MOTIVO_TITULO, pulsoTituloMs: Efectos.PULSO_TITULO_MS,
    menu: [
        // cinco opciones: el menú las muestra en una sola columna
        { clave: "MENU_SECTORS", accion: Flujo.ACCION_PAGINA, valor: 0 },
        { clave: "MENU_ENDLESS", accion: Flujo.ACCION_PAGINA, valor: 1 }, // sin fin desde el sector 4 (Paginas.sinFin)
        { clave: "MENU_TUTORIAL", accion: Flujo.ACCION_TUTORIAL },
        { clave: "MENU_SCORES", accion: Flujo.ACCION_RECORDS },
        { clave: "MENU_INTRO", accion: Flujo.ACCION_INTRO },     // ver la intro otra vez
    ],
    paginas: [Paginas.sectores, Paginas.sinFin],
    alIniciarJuego: (valor: number) => {
        if (valor >= Valores.VALOR_SIN_FIN && Valores.PRUEBA_SECTOR == 0) {
            modoPartida = ModoJuego.SinFin
            Juego.iniciar(modoPartida, 0, Azar.nuevaSemilla())
        } else {   // valor 0 = final del tutorial (Flujo.jugar(0)) -> sector 1
            modoPartida = ModoJuego.Sectores
            Juego.iniciar(modoPartida, valor >= Valores.VALOR_SIN_FIN ? Valores.PRUEBA_SECTOR : Math.max(1, valor), 0)
        }
    },
    alActualizarJuego: (dt: number, i: Botones.EstadoBotones) => {
        if (Juego.actualizar(dt, i) == Juego.Suceso.Fin) {
            const r = Juego.resultado()
            Flujo.terminarPartida(r.puntos, r.extra, r.cuenta)
        }
    },
    alDibujarJuego: () => { Juego.dibujar(); Panel.dibujar(Juego.vista(), false); Pantalla.dibujarEncima() },
    alPausarJuego: () => { },
    alReanudarJuego: () => { },
    alSalir: () => {                // pausa -> reiniciar o al título
        const r = Juego.resultado() // anota mejor combo y mejor oleada (llamarla dos veces no cambia nada)
        if (r.cuenta !== false) {   // recordFin no se llama aquí
            if (modoPartida == ModoJuego.SinFin) {
                if (r.puntos > Progreso.recordSinFin()) Progreso.ponerRecordSinFin(r.puntos)
            } else if (r.puntos > Progreso.recordSectores()) Progreso.ponerRecordSectores(r.puntos)
        }
        Juego.detener()
        return r
    },
    tutorial: TutorialJuego.guion,
    lineasFin: Panel.lineasFin,
    recordFin: Panel.recordFin,
    textoExtra: Panel.textoExtra,
    objetosPrueba: Juego.objetosPrueba,
})
