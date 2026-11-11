// Páginas propias sobre el fondo del título: la elección de sector (primera página) y el modo sin fin
// cerrado (segunda página).
//
// Elección de sector: recuadro entero, SEL_TITLE en y 6; cinco filas en y = 20 + 15 i, cada una con un símbolo de
// estado en (10, y - 1) (superado: marca de visto ACENTO; abierto: círculo de radio 2 BLANCO; cerrado: candado grande
// MARCO), «S1» a «S5» en x 22 (APAGADO), el nombre SEC_i en x 42 (cerrado: MARCO) y la mejor oleada «OL1» a «OL6» o
// «FW» alineada a la derecha hasta x 150 (APAGADO); marco de la elección (6, y - 3)-(154, y + 11) ACENTO; en y 99
// SEL_LOCKED mientras el cursor está en un sector cerrado, en y 108 SEL_KEYS.
//
// Botones solo a través del estado que da el Flujo: ARRIBA y ABAJO dan la vuelta; un botón mantenido repite tras 400 ms
// cada 150 ms, medido con Flujo.tiempo() (alActualizar no recibe dt); una pulsación nueva vuelve a empezar la espera. A
// en un sector abierto o superado -> Flujo.jugar(i + 1); en uno cerrado suena Efectos.RECHAZO; B -> vuelve al título.
// alEntrar elige de entrada el sector desbloqueado más alto. Los textos se montan solo cuando pueden haber
// cambiado (el cursor).
//
// Modo sin fin: la opción «Sin fin» del menú abre la segunda página. Con el sector 4 alcanzado (Progreso.desbloqueado()
// >= Valores.SIN_FIN_DESDE_SECTOR: ya conoce los 8 bits) empieza el modo sin fin enseguida (Flujo.jugar(100); la página
// no dibuja nada en esa imagen). Antes muestra MENU_ENDLESS, el candado grande y el texto SEL_LOCKED («Completa el
// sector 3»); A o B -> vuelve al título.

namespace Paginas {
    const CODIGOS = ["S1", "S2", "S3", "S4", "S5"]
    // Progreso.mejorOleadaSector de 0 a 7 (7 = firewall)
    const ETIQUETAS_OLEADA = ["", "OL1", "OL2", "OL3", "OL4", "OL5", "OL6", "FW"]
    const nombres: string[] = ["", "", "", "", ""]
    let elegido = 0
    let textosListos = false, cBloqueado = -1
    let tTitulo = "", tBotones = "", tBloqueado = ""
    let repetirDir = 0, repetirMs = 0

    function abierto(i: number): boolean { return Valores.TODO_ABIERTO || i + 1 <= Progreso.desbloqueado() }

    function prepararTextos(): void {
        if (!textosListos) {
            textosListos = true
            for (let i = 0; i < Valores.SECTORES_TOTAL; i++) nombres[i] = Textos.texto("SEC_" + (i + 1))
            tTitulo = Textos.texto("SEL_TITLE")
            tBotones = Textos.texto("SEL_KEYS")
            cBloqueado = -1
        }
        // «Completa el sector {0}»: el sector justo antes del cerrado (eso siempre hace falta de verdad)
        if (cBloqueado != elegido) { cBloqueado = elegido; tBloqueado = Textos.rellenar("SEL_LOCKED", elegido) }
    }

    function mover(d: number): void {
        elegido = (elegido + d + Valores.SECTORES_TOTAL) % Valores.SECTORES_TOTAL
        Sonido.tocar(Sonido.MENU_MOVER)
    }

    let textosSinFinListos = false
    let tSinFin = "", tSinFinBloqueado = "", tVolver = ""

    function sinFinAbierto(): boolean {
        return Valores.TODO_ABIERTO || Progreso.desbloqueado() >= Valores.SIN_FIN_DESDE_SECTOR
    }

    export const sinFin: Flujo.Pagina = {
        alActualizar: (i: Botones.EstadoBotones) => {
            if (sinFinAbierto()) { Flujo.jugar(Valores.VALOR_SIN_FIN); return false }
            if (i.pulsados & (Botones.A | Botones.B)) { Sonido.tocar(Sonido.MENU_VOLVER); return true }
            return false
        },
        alDibujar: () => {
            if (sinFinAbierto()) return
            if (!textosSinFinListos) {
                textosSinFinListos = true
                tSinFin = Textos.texto("MENU_ENDLESS")
                tSinFinBloqueado = Textos.rellenar("SEL_LOCKED", Valores.SIN_FIN_DESDE_SECTOR - 1)
                tVolver = Textos.texto("BACK")
            }
            Pantalla.dibujarRecuadro(8, 46, 152, 106) // debajo del rótulo, como la oferta del tutorial
            Pantalla.imprimirCentrado(tSinFin, Valores.SIN_FIN_TITULO_Y, Graficos.ACENTO)
            screen.drawTransparentImage(Graficos.icono(Graficos.ICONO_CANDADO_GRANDE), 78, Valores.SIN_FIN_ICONO_Y)
            Pantalla.imprimirCentrado(tSinFinBloqueado, Valores.SIN_FIN_BLOQUEADO_Y, Graficos.BLANCO)
            Pantalla.imprimirCentrado(tVolver, Valores.SIN_FIN_VOLVER_Y, Graficos.APAGADO)
        }
    }

    export const sectores: Flujo.Pagina = {
        alEntrar: () => {
            elegido = Math.max(1, Math.min(Valores.SECTORES_TOTAL, Progreso.desbloqueado())) - 1
            repetirDir = 0
        },
        alActualizar: (i: Botones.EstadoBotones) => {
            const ahora = Flujo.tiempo()
            if (i.pulsados & Botones.U) {
                mover(-1); repetirDir = -1; repetirMs = ahora + Valores.SEL_ESPERA_MS
            } else if (i.pulsados & Botones.D) {
                mover(1); repetirDir = 1; repetirMs = ahora + Valores.SEL_ESPERA_MS
            } else if (repetirDir != 0
                && (i.mantenidos & (repetirDir < 0 ? Botones.U : Botones.D))) {
                if (ahora >= repetirMs) { mover(repetirDir); repetirMs = ahora + Valores.SEL_REPETIR_MS }
            } else repetirDir = 0
            if (i.pulsados & Botones.A) {
                if (abierto(elegido)) { Sonido.tocar(Sonido.MENU_OK); Flujo.jugar(elegido + 1); return false }
                Sonido.tocar(Efectos.RECHAZO)
            } else if (i.pulsados & Botones.B) { Sonido.tocar(Sonido.MENU_VOLVER); return true }
            return false
        },
        alDibujar: () => {
            prepararTextos()
            Pantalla.dibujarRecuadro(0, 0, 160, 120)
            Pantalla.imprimirCentrado(tTitulo, Valores.SEL_TITULO_Y, Graficos.ACENTO)
            for (let i = 0; i < Valores.SECTORES_TOTAL; i++) {
                const y = Valores.SEL_FILA_Y0 + Valores.SEL_FILA_DY * i
                const ok = abierto(i)
                if (Progreso.superado(i + 1)) {
                    screen.drawTransparentImage(Graficos.icono(Graficos.ICONO_VISTO), Valores.SEL_ICONO_X, y - 1)
                } else if (ok) {
                    screen.drawCircle(Valores.SEL_ICONO_X + 3, y + 3, 2, Graficos.BLANCO)
                } else {
                    screen.drawTransparentImage(Graficos.icono(Graficos.ICONO_CANDADO_GRANDE),
                        Valores.SEL_ICONO_X + 1, y - 1)
                }
                screen.print(CODIGOS[i], Valores.SEL_CODIGO_X, y, Graficos.APAGADO, image.font8)
                screen.print(nombres[i], Valores.SEL_NOMBRE_X, y, ok ? Graficos.BLANCO : Graficos.MARCO, image.font8)
                const b = ETIQUETAS_OLEADA[Math.min(Valores.SEL_OLEADA_FW, Progreso.mejorOleadaSector(i + 1))]
                if (b.length > 0) {
                    screen.print(b, Valores.SEL_DERECHA_X - b.length * Nucleo.ANCHO_LETRA,
                        y, Graficos.APAGADO, image.font8)
                }
                if (i == elegido) {
                    screen.drawRect(Valores.SEL_MARCO_X0, y - 3, Valores.SEL_MARCO_X1 - Valores.SEL_MARCO_X0, 14,
                        Graficos.ACENTO)
                }
            }
            if (!abierto(elegido)) Pantalla.imprimirCentrado(tBloqueado, Valores.SEL_BLOQUEADO_Y, Graficos.APAGADO)
            Pantalla.imprimirCentrado(tBotones, Valores.SEL_BOTONES_Y, Graficos.APAGADO)
        }
    }
}
