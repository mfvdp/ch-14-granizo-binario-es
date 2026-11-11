// Franja de arriba (panel), tarjetas del sector y final, líneas del fin de partida, texto extra de los récords y línea
// del título. Lee Juego.vista(), Progreso y Textos; nunca cambia la partida. Cada texto se vuelve a montar solo cuando
// puede haber cambiado (un valor nuevo), nunca en cada imagen (c… = el valor de la última vez, t… = su texto); cada
// texto dice su fuente (font8 o font5).
//
// recordFin anota el récord del modo ANTES de la partida; alSalir en main.ts lo anota al dejar la partida en la pausa.

namespace Panel {
    const CODIGOS = ["S1", "S2", "S3", "S4", "S5"]
    const TEXTOS_GRADO = ["x1", "x2", "x3", "x4", "x5"]
    let cPuntos = -1, tPuntos = ""
    let cSuma = -1, tSuma = ""
    let cOleada = -1, tOleada = ""
    let cCombo = -1, tCombo = ""   // número del combo desde x5
    let tSinFin = "", sinFinListo = false     // «Sin fin» en la tarjeta tras el firewall 3
    // textos de la tarjeta (se vuelven a montar solo si cambia el tipo de tarjeta, el valor o el sector)
    let cTipo = -1, cValorTarjeta = -1, cSectorTarjeta = -1
    let tTitulo = "", tPuntosTarjeta = "", tLinea = "", tPuntosFin = ""

    // Franja de arriba, y 0 a 9 (el fondo lo pinta Juego.dibujar). Tutorial: suma y combo a la derecha de
    // las celdas (x 118).
    export function dibujar(v: Juego.Vista, esTutorial: boolean): void {
        if (v.patron != cSuma) { cSuma = v.patron; tSuma = "=" + v.patron }
        const grado = TEXTOS_GRADO[Math.max(0, Math.min(4, v.grado))],
            tc = v.grado > 0 ? Graficos.AMARILLO : Graficos.APAGADO
        if (esTutorial) {
            screen.print(tSuma, Valores.TUT_SUMA_X, Valores.TUT_SUMA_Y, Graficos.BLANCO, image.font8)
            screen.print(grado, Valores.TUT_SUMA_X, Valores.TUT_COMBO_Y, tc, image.font8)
            return
        }
        const sinFin = v.modo == ModoJuego.SinFin
        if (sinFin) {
            if (v.oleadaSinFin != cOleada) {
                cOleada = v.oleadaSinFin
                tOleada = Textos.rellenar("HUD_WAVE", v.oleadaSinFin)
            }
            screen.print(tOleada, Valores.PANEL_SECTOR_X, Valores.PANEL_TEXTO_Y, Graficos.APAGADO, image.font8)
        } else {
            screen.print(CODIGOS[Math.max(0, Math.min(4, v.sector - 1))],
                Valores.PANEL_SECTOR_X, Valores.PANEL_TEXTO_Y, Graficos.APAGADO, image.font8)
        }
        const hayFirewall = (v.fase >= Fase.FirewallEntra && v.fase <= Fase.FirewallRoto)
            || (v.fase >= Fase.NucleoPerdido && v.enFirewall)
        if (hayFirewall) {
            // firewall: llama + barra de los bloques que quedan en esta capa (PELIGRO sobre MARCO)
            const barra = Valores.PANEL_BARRA_SIN_FIN
            const bx = sinFin ? barra[0] : Valores.PANEL_BARRA_X, bw = sinFin ? barra[2] : Valores.PANEL_BARRA_ANCHO
            screen.drawTransparentImage(Graficos.icono(Graficos.ICONO_LLAMA),
                sinFin ? Valores.PANEL_LLAMA_X_SIN_FIN : Valores.PANEL_LLAMA_X, Valores.PANEL_LLAMA_Y)
            screen.fillRect(bx, Valores.PANEL_BARRA_Y, bw, Valores.PANEL_BARRA_ALTO, Graficos.MARCO)
            if (v.bloques > 0) {
                screen.fillRect(bx, Valores.PANEL_BARRA_Y, Math.idiv(bw * v.bloquesEnteros, v.bloques),
                    Valores.PANEL_BARRA_ALTO, Graficos.PELIGRO)
            }
        } else if (!sinFin) {
            // seis marcas de las oleadas: hechas ACENTO, la actual ACENTO parpadeando cada 500 ms, las que faltan MARCO
            const encendida = (v.tiempoMs % (2 * Valores.PANEL_MARCA_PARPADEO_MS)) < Valores.PANEL_MARCA_PARPADEO_MS
            for (let i = 0; i < Valores.OLEADAS_POR_SECTOR; i++) {
                const actual = i == v.oleada - 1
                const hecho = i < v.oleada - 1 || (actual && (v.fase == Fase.OleadaHecha
                    || v.fase == Fase.SectorSeguro || v.fase == Fase.Final))
                screen.fillRect(Valores.PANEL_MARCAS_X + Valores.PANEL_MARCAS_DX * i,
                    Valores.PANEL_MARCAS_Y, Valores.PANEL_MARCA,
                    Valores.PANEL_MARCA, hecho || (actual && encendida) ? Graficos.ACENTO : Graficos.MARCO)
            }
        }
        if (Juego.tapado()) return                                         // una tarjeta muestra los valores
        screen.print(grado, Valores.PANEL_COMBO_X, Valores.PANEL_TEXTO_Y, tc, image.font8)
        // desde x5 el número del combo sale pequeño encima de la barra de la ventana (la meta «Combo n» del fin de
        // partida lo cuenta); la barra baja a las filas de abajo de la franja
        const grande = v.combo >= Valores.GRADOS_COMBO[Valores.GRADOS_COMBO.length - 1]
        if (grande) {
            if (v.combo != cCombo) { cCombo = v.combo; tCombo = "" + v.combo }
            screen.print(tCombo, Valores.PANEL_VENTANA_X, Valores.PANEL_TEXTO_Y, Graficos.AMARILLO, image.font5)
        }
        if (v.combo >= 1) {
            screen.fillRect(Valores.PANEL_VENTANA_X, grande ? Valores.PANEL_VENTANA_Y_X5 : Valores.PANEL_VENTANA_Y,
                Math.idiv(Valores.PANEL_VENTANA_ANCHO * v.ventanaPct, 100), Valores.PANEL_VENTANA_ALTO, Graficos.ACENTO)
        }
        screen.print(tSuma, Valores.PANEL_SUMA_X, Valores.PANEL_TEXTO_Y, Graficos.BLANCO, image.font8)
        if (v.puntos != cPuntos) { cPuntos = v.puntos; tPuntos = "" + v.puntos }
        screen.print(tPuntos, Valores.PANEL_PUNTOS_DERECHA + 1 - Nucleo.ANCHO_LETRA * tPuntos.length,
            Valores.PANEL_TEXTO_Y, Graficos.BLANCO, image.font8)
    }

    // tipo 0 = SectorSeguro (recuadro, «¡SECTOR 2 SEGURO!», puntos del sector, tres anillos, «Próximo: RED»), 1 = Final
    // (recuadro, END_TITLE, END_LINE, puntos totales, anillos que laten). Las dos con el Calliope Hacker en su
    // escritorio a la izquierda de los anillos (32 x 20, Graficos.dibujarHackerTarjeta; en la tarjeta final con
    // los brazos arriba).
    export function dibujarTarjeta(v: Juego.Vista, tipo: number, edadMs: number): void {
        const valor = tipo == 0 ? v.puntosSector : v.puntos
        if (tipo != cTipo || valor != cValorTarjeta || v.sector != cSectorTarjeta) {
            cTipo = tipo; cValorTarjeta = valor; cSectorTarjeta = v.sector
            tPuntosFin = Textos.texto("GO_SCORE"); tPuntosTarjeta = "" + valor
            if (tipo == 0) {
                tTitulo = Textos.rellenar("SC_DONE", v.sector)
                tLinea = Textos.texto("SC_NEXT") + " "
                    + Textos.texto("SEC_" + Math.min(Valores.SECTORES_TOTAL, v.sector + 1))
            } else { tTitulo = Textos.texto("END_TITLE"); tLinea = Textos.texto("END_LINE") }
        }
        Pantalla.dibujarRecuadro(Valores.TARJETA_X0, Valores.TARJETA_Y0, Valores.TARJETA_X1, Valores.TARJETA_Y1)
        Pantalla.imprimirCentrado(tTitulo, Valores.TARJETA_TITULO_Y, tipo == 0 ? Graficos.ACENTO : Graficos.AMARILLO)
        let ry = Valores.TARJETA_ANILLOS_Y + Valores.TARJETA_ANILLO_R, r = Valores.TARJETA_ANILLO_R
        if (tipo == 0) {
            Pantalla.imprimirLinea(tPuntosFin, tPuntosTarjeta, Valores.TARJETA_PUNTOS_Y, 20, 140)
            Pantalla.imprimirCentrado(tLinea, Valores.TARJETA_PROXIMO_Y, Graficos.APAGADO)
            // el Calliope Hacker
            Graficos.dibujarHackerTarjeta(Valores.TARJETA_FIGURA_X, Valores.TARJETA_FIGURA_Y, false, false, edadMs)
            if (v.modo == ModoJuego.Sectores && v.sector == Valores.SIN_FIN_DESDE_SECTOR - 1) {
                // el firewall 3 abre el modo sin fin: marca de visto + «Sin fin» debajo del sector siguiente
                if (!sinFinListo) {
                    sinFinListo = true; tSinFin = Textos.texto("MENU_ENDLESS")
                }
                const w = Valores.TARJETA_ICONO + Valores.TARJETA_HUECO + tSinFin.length * Nucleo.ANCHO_LETRA
                const x = (160 - w) >> 1
                screen.drawTransparentImage(Graficos.icono(Graficos.ICONO_VISTO), x, Valores.TARJETA_SIN_FIN_Y)
                screen.print(tSinFin, x + Valores.TARJETA_ICONO + Valores.TARJETA_HUECO, Valores.TARJETA_SIN_FIN_Y,
                    Graficos.ACENTO, image.font8)
            }
        } else {
            Pantalla.imprimirCentrado(tLinea, Valores.TARJETA_LINEA_Y, Graficos.BLANCO)
            Pantalla.imprimirLinea(tPuntosFin, tPuntosTarjeta, Valores.TARJETA_FIN_PUNTOS_Y, 20, 140)
            // brazos arriba
            Graficos.dibujarHackerTarjeta(Valores.TARJETA_FIGURA_X, Valores.TARJETA_FIN_FIGURA_Y, true, false, edadMs)
            ry = Valores.TARJETA_PROXIMO_Y + Valores.TARJETA_ANILLO_R + 4
            r += Animacion.triangulo(edadMs, Valores.PULSO_NUCLEO_MS) >= 500 ? 1 : 0 // los anillos laten
        }
        for (let k = 0; k < Valores.NUCLEO_MAX; k++) screen.drawCircle(68 + 12 * k, ry, r, Graficos.BRILLO_NUCLEO)
    }

    // Parejas de etiqueta y valor encima de la línea de los puntos del recuadro de fin de partida; se llama una
    // vez por resultado.
    //
    // Próxima meta en los sectores: «Firewall k» si la partida terminó en las oleadas de un sector aún no superado,
    // «Sector k+1» si terminó en el firewall o en un sector ya superado («Firewall 5» si terminó en el último
    // firewall); después del final, o si no queda nada, «Combo mejor+5». En el modo sin fin: «Oleada max(mejor,
    // alcanzada) + 3». Etiqueta + valor <= 22 letras (la línea va de x 12 a 148).
    export function lineasFin(o: Memoria.Desenlace): string[] {
        const v = Juego.vista()
        const objetivo = Textos.texto("GO_NEXT")
        if (v.modo == ModoJuego.SinFin) {
            const w = o.extra - Valores.EXTRA_SIN_FIN_BASE, lw = Textos.texto("GO_WAVE")
            return [lw, "" + w, objetivo, lw + " " + (Math.max(Progreso.mejorOleada(), w) + 3)]
        }
        const k = Math.max(1, Math.min(Valores.SECTORES_TOTAL, o.extra)), ls = Textos.texto("GO_SECTOR")
        let meta = ""
        if (o.extra < Valores.EXTRA_SECTORES_HECHOS) {
            if (!v.enFirewall && !Progreso.superado(k)) meta = Textos.texto("GO_FIREWALL") + " " + k
            else if (k < Valores.SECTORES_TOTAL) meta = ls + " " + (k + 1)
            else if (v.enFirewall) meta = Textos.texto("GO_FIREWALL") + " " + k
        }
        if (meta.length == 0) meta = Textos.texto("GO_COMBO") + " " + (Progreso.mejorCombo() + 5)
        return [ls, "" + k, objetivo, meta]
    }

    // tabla de récords: «S3» sectores, «S*» todos los sectores superados, «OL17» sin fin
    export function textoExtra(v: number): string {
        if (v >= Valores.EXTRA_SIN_FIN_BASE) return "OL" + (v - Valores.EXTRA_SIN_FIN_BASE)
        if (v >= Valores.EXTRA_SECTORES_HECHOS) return "S*"
        return v > 0 ? "S" + v : ""
    }

    // récord del modo de esta partida, el de ANTES de jugarla; anota el nuevo (lo escribe el guardado
    // que viene después)
    export function recordFin(puntos: number): number {
        if (Juego.vista().modo == ModoJuego.SinFin) {
            const antes = Progreso.recordSinFin()
            if (puntos > antes) Progreso.ponerRecordSinFin(puntos)
            return antes
        }
        const antes = Progreso.recordSectores()
        if (puntos > antes) Progreso.ponerRecordSectores(puntos)
        return antes
    }

    // «S3 . OL17», lo dibuja Cine.dibujarTitulo en y 108 (sin el gancho lineaTitulo de la plantilla); la parte del modo
    // sin fin solo después de una partida sin fin («S1» con una memoria nueva, nunca «OL0»)
    export function lineaTitulo(): string {
        const w = Progreso.mejorOleada()
        return "S" + Progreso.desbloqueado() + (w > 0 ? " . OL" + w : "")
    }
}
