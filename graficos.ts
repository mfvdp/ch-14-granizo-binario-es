// Papeles de la paleta, siete paletas, la función aspecto y todo lo que se dibuja con órdenes. En el campo y en la
// consola: paquetes, bloques del firewall, borde de llamas, núcleo, línea del núcleo, celdas de los bits, indicadores y
// rayo; además la lluvia de datos (intro y título), el núcleo hexagonal de la intro y el Calliope Hacker
// en las tarjetas.
//
// Normas: las únicas imágenes img del juego están aquí y nunca se cambian ni se copian; preparar() no reserva memoria;
// las paletas solo se cambian (48 bytes cada una, nunca en cada imagen); cada color es uno de los papeles de abajo. El
// texto de cada número se monta una sola vez y se guarda, así dibujar no crea textos nuevos en cada imagen.

namespace Graficos {
    // papeles de la paleta: el mismo número en todas las paletas
    export const NEGRO = 0, BLANCO = 1, ACENTO = 2, ACENTO_OSCURO = 3, AMARILLO = 4, CUERPO_PAQUETE = 5
    export const BORDE_PAQUETE = 6, PELIGRO = 7, APAGADO = 8, MARCO = 9, CAMPO = 10, LINEAS = 11
    export const BRILLO_NUCLEO = 12, BIT_ENCENDIDO = 13, ESPECIAL = 14, TINTA = 15

    // siete paletas de 48 bytes cada una; S1 = ValoresJuego.PALETA = "palette" en pxt.json
    export const PALETA_S1 = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 06160e 0d3321 9dffc8 b8ff5c 2a1440 06080f`
    export const PALETA_S2 = hex`
        000000 ffffff ffb02e a56a0e fff06a 2a1c06 ffd27a ff3b4a
        9aa3b5 4a5570 170f03 332208 ffe3a0 ffcc33 3a1230 06080f`
    export const PALETA_S3 = hex`
        000000 ffffff 35d6ff 0f6f8f ffe04b 06202e 8de8ff ff3b4a
        9aa3b5 4a5570 030f1a 0a2a40 c0f4ff 5ef0ff 2a1440 06080f`
    export const PALETA_S4 = hex`
        000000 ffffff c56bff 6a2aa0 ffd84b 1c0a2e e0b0ff ff3b4a
        9aa3b5 4a5570 0c0416 24103a f0d8ff d98cff 0a2a2a 06080f`
    export const PALETA_S5 = hex`
        000000 ffffff ff5a3c a0281a ffe04b 2a0a06 ffb09a ff3b4a
        9aa3b5 4a5570 150303 3a0c08 ffd0c0 ff8c5a 1a1a3a 06080f`
    export const PALETA_INTRO = hex`
        000000 ffffff 35e07a 148a46 f5e04b 0f2a1c 7df0a8 ff3b4a
        9aa3b5 4a5570 020804 0d3321 9dffc8 b8ff5c 7a1020 06080f`
    export const PALETA_ALARMA = hex`
        000000 ffffff ff3b4a a0281a ffe04b 2a0a06 ff9a9a ff3b4a
        9aa3b5 4a5570 200408 4a0c10 ffc0c0 ff6a5a 7a1020 06080f`

    // Números de icono para icono(id). Los iconos del paquete van en tinta (15) sobre el cuerpo del potenciador; los
    // _AMARILLO van en amarillo (4) para la consola (indicadores, candado sobre una celda apagada).
    export const ICONO_PEM = 0, ICONO_RELOJ = 1, ICONO_CANDADO = 2, ICONO_CANDADO_AMARILLO = 3
    export const ICONO_VISTO = 4, ICONO_CANDADO_GRANDE = 5, ICONO_LLAMA = 6, ICONO_RELOJ_AMARILLO = 7

    // ---------------------------------------------------------------- imágenes: flechas de 7 x 5 < ^ v >
    const FLECHA_L = img`
        . . 1 . . . .
        . 1 1 . . . .
        1 1 1 1 1 1 1
        . 1 1 . . . .
        . . 1 . . . .
    `
    const FLECHA_U = img`
        . . . 1 . . .
        . . 1 1 1 . .
        . 1 1 1 1 1 .
        . . 1 1 1 . .
        . . 1 1 1 . .
    `
    const FLECHA_D = img`
        . . 1 1 1 . .
        . . 1 1 1 . .
        . 1 1 1 1 1 .
        . . 1 1 1 . .
        . . . 1 . . .
    `
    const FLECHA_R = img`
        . . . . 1 . .
        . . . . 1 1 .
        1 1 1 1 1 1 1
        . . . . 1 1 .
        . . . . 1 . .
    `
    const FLECHA_GRIS_L = img`
        . . 8 . . . .
        . 8 8 . . . .
        8 8 8 8 8 8 8
        . 8 8 . . . .
        . . 8 . . . .
    `
    const FLECHA_GRIS_U = img`
        . . . 8 . . .
        . . 8 8 8 . .
        . 8 8 8 8 8 .
        . . 8 8 8 . .
        . . 8 8 8 . .
    `
    const FLECHA_GRIS_D = img`
        . . 8 8 8 . .
        . . 8 8 8 . .
        . 8 8 8 8 8 .
        . . 8 8 8 . .
        . . . 8 . . .
    `
    const FLECHA_GRIS_R = img`
        . . . . 8 . .
        . . . . 8 8 .
        8 8 8 8 8 8 8
        . . . . 8 8 .
        . . . . 8 . .
    `
    // iconos de 5 x 5 sobre el cuerpo del potenciador (tinta) y para la consola (amarillo)
    const IMG_PEM = img`
        f . f . f
        . f f f .
        f f f f f
        . f f f .
        f . f . f
    `
    const IMG_RELOJ = img`
        . f f f .
        f . f . f
        f . f f f
        f . . . f
        . f f f .
    `
    const IMG_RELOJ_AMARILLO = img`
        . 4 4 4 .
        4 . 4 . 4
        4 . 4 4 4
        4 . . . 4
        . 4 4 4 .
    `
    const IMG_CANDADO = img`
        . f f f .
        . f . f .
        f f f f f
        f f . f f
        f f f f f
    `
    const IMG_CANDADO_AMARILLO = img`
        . 4 4 4 .
        . 4 . 4 .
        4 4 4 4 4
        4 4 . 4 4
        4 4 4 4 4
    `
    // página de sectores: marca de visto 7 x 7 (acento), candado grande 5 x 7 (marco); panel: llama del firewall 7 x 7
    const IMG_VISTO = img`
        . . . . . . 2
        . . . . . 2 2
        . . . . 2 2 .
        2 . . 2 2 . .
        2 2 2 2 . . .
        . 2 2 . . . .
        . . 2 . . . .
    `
    const IMG_CANDADO_GRANDE = img`
        . 9 9 9 .
        9 . . . 9
        9 . . . 9
        9 9 9 9 9
        9 9 . 9 9
        9 9 . 9 9
        9 9 9 9 9
    `
    const IMG_LLAMA = img`
        . . . 7 . . .
        . . 7 7 . . .
        . . 7 4 7 . .
        . 7 4 4 7 . 7
        7 7 4 4 4 7 7
        7 4 4 4 4 4 7
        . 7 7 7 7 7 .
    `

    export function flecha(k: number, apagada: boolean): Image {
        if (apagada) return k == 0 ? FLECHA_GRIS_L : k == 1 ? FLECHA_GRIS_U : k == 2 ? FLECHA_GRIS_D : FLECHA_GRIS_R
        return k == 0 ? FLECHA_L : k == 1 ? FLECHA_U : k == 2 ? FLECHA_D : FLECHA_R
    }
    export function icono(id: number): Image {
        switch (id) {
            case ICONO_PEM: return IMG_PEM
            case ICONO_RELOJ: return IMG_RELOJ
            case ICONO_CANDADO: return IMG_CANDADO
            case ICONO_CANDADO_AMARILLO: return IMG_CANDADO_AMARILLO
            case ICONO_VISTO: return IMG_VISTO
            case ICONO_CANDADO_GRANDE: return IMG_CANDADO_GRANDE
            case ICONO_RELOJ_AMARILLO: return IMG_RELOJ_AMARILLO
            default: return IMG_LLAMA
        }
    }

    // ---------------------------------------------------------------- textos (se montan una vez por valor)
    let textosNum: string[] = []
    export function textoNum(v: number): string {
        if (v < 0 || v > 255) return "" + v
        if (!textosNum[v]) textosNum[v] = "" + v
        return textosNum[v]
    }
    let textosHex: string[] = []
    function letraHex(v: number): string {
        v &= 15
        if (!textosHex[v]) textosHex[v] = "0123456789ABCDEF".charAt(v)
        return textosHex[v]
    }

    // ---------------------------------------------------------------- paletas
    // Al arrancar no hay nada que preparar: las imágenes ya están en la memoria flash y los textos se guardan
    // cuando hacen falta.
    export function preparar(): void { }

    function usarPaleta(b: Buffer): void { image.setPalette(Valores.CAMBIAR_PALETAS ? b : PALETA_S1) }

    // Sector 1 a 5 (otro valor: S1). Con CAMBIAR_PALETAS en false siempre S1: la plantilla pone sus propias paletas
    // (tarjeta del estudio y otras páginas suyas), así que aspecto() tiene que volver a poner S1 y no puede quedarse
    // sin hacer nada.
    export function ponerPaletaSector(sector: number): void {
        usarPaleta(sector == 2 ? PALETA_S2 : sector == 3 ? PALETA_S3
            : sector == 4 ? PALETA_S4 : sector == 5 ? PALETA_S5 : PALETA_S1)
    }
    export function ponerPaletaIntro(): void { usarPaleta(PALETA_INTRO) }
    export function ponerPaletaAlarma(): void { usarPaleta(PALETA_ALARMA) }
    export function ponerPaletaEstudio(): void { usarPaleta(PALETA_S1) }
    // Escena 2 de la intro: el cuarto del Calliope Hacker usa la paleta fija del estudio de la plantilla. Con
    // CAMBIAR_PALETAS en false se queda S1 (la figura sale con otros colores, pero se reconoce).
    export function ponerPaletaCuarto(): void { usarPaleta(Flujo.PALETA_ESTUDIO) }

    // Función aspecto(m): en el título, la paleta de Progreso.paletaTitulo(); jugando, la del sector actual
    // (Juego.vista().sector; en el modo sin fin el sector 0 usa S5; en la tarjeta SectorSeguro ya la del sector
    // siguiente); mientras una tarjeta con el Calliope Hacker tapa el campo (Juego.tarjetaVisible), su paleta de
    // tarjeta; en el tutorial y en el estudio, S1. Color de fondo: CAMPO. El Flujo la llama antes de alIniciarJuego;
    // por eso Juego.iniciar pone él mismo la paleta de la partida nueva.
    export function aspecto(m: number): void {
        if (m == Flujo.Estado.Titulo) ponerPaletaSector(Progreso.paletaTitulo())
        else if (m == Flujo.Estado.Jugando) {
            const g = Juego.vista() // la tarjeta del sector ya muestra el sector siguiente
            const s = g.fase == Fase.SectorSeguro ? g.sector + 1 : g.sector
            if (Juego.tarjetaVisible()) ponerPaletaTarjeta(s > 0 ? s : Valores.SECTORES_TOTAL)
            else ponerPaletaSector(s > 0 ? s : Valores.SECTORES_TOTAL)
        }
        else ponerPaletaEstudio()
        scene.setBackgroundColor(CAMPO)
    }

    // ----------------------------------------------------------- el Calliope Hacker en las tarjetas
    // La figura de la plantilla (Flujo.HACKER, 64 x 40, paleta del estudio) no cabe en las tarjetas de 136 x 76 entre
    // las líneas de texto. Por eso aquí hay una versión a media escala hecha a partir de ella (32 x 20, retocada a
    // mano): figura con capucha, de espaldas, en el escritorio, con un borde de luz azul claro; monitor con código,
    // Calliope mini, GameKit, silla y zapatillas turquesas, gato dormido, mochila y cajonera con ruedas. HACKER_ALEGRE
    // levanta los dos brazos (tarjeta final).
    //
    // Los números son papeles de la paleta de tarjeta (ponerPaletaTarjeta): fijos BLANCO 1, AMARILLO 4, PELIGRO 7
    // (rojo), APAGADO 8 (gris claro), MARCO 9 (gris, también la madera oscura y la sombra turquesa), TINTA 15
    // (sudadera, monitor) y tres papeles que ninguna tarjeta usa para otra cosa: CUERPO_PAQUETE 5 = madera (escritorio,
    // mano), BORDE_PAQUETE 6 = azul claro (borde de luz, código, placa del Calliope mini), ESPECIAL 14 = turquesa.
    //
    // Fondo: un rectángulo ACENTO_OSCURO (el cuarto con la luz del sector) que pinta dibujarHackerTarjeta. No LINEAS:
    // sobre ese color la sudadera negra (TINTA) casi no se distinguiría y la figura no parecería una persona.
    export const HACKER_ANCHO = 32, HACKER_ALTO = 20
    const HACKER_SENTADO = img`
        . . . . . . . . f f f 6 . . . 9 9 9 9 9 9 9 9 9 9 9 9 . . . . .
        . . . . . . f f f f f 6 . . . f f f f f f f f f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f 6 6 6 6 f f f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f f 4 4 4 4 4 f f f f . . . . .
        . . . . . f f f f f f f 6 . . f f f e e e f f f f f f . 4 . 4 .
        . . . . . f f f f f f f 6 . . f f 7 7 7 7 f f f f f f 4 6 6 6 4
        . . . . f f f f f f f f f 6 . f f 6 6 6 6 6 6 f f f f 6 6 7 6 6
        . . e e e e f f f f f f f f 6 f f f f f f f f f f f f 4 6 6 6 4
        . . e e e e 9 f f f f f f f f 6 . . . . 9 9 . . . . . . 4 . 4 .
        . . 9 e e e 9 f f f f f f f f f 5 f 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . 9 e e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f f f f f f f 5 5
        . . 9 9 e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f 1 f 8 f 7 7 5 5
        . . . 9 e 9 f f f f f f f f f 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . e e e e e e e e f f f f f . . . . . . 9 . . . . 9 8 8 8 8
        . . . . . . . . f . f f f f f f 9 . . 9 e 9 . . . . . 9 9 9 9 9
        . f . f . . . . f . e e e f f f . . 9 e e e 9 . . . . 9 8 8 8 8
        . 1 1 1 1 . . . f . 1 1 1 f f f . . 9 e e e 9 . . . . 9 9 9 9 9
        1 1 f 1 1 1 . f f f f f f e e e e e . 9 e e 9 . . . . 9 8 8 8 8
        9 e e e e 9 . 9 . . . 9 . 1 1 1 1 1 . 9 9 9 . . . . . 9 9 9 9 9
        . 9 9 9 9 . . . . . . . . . . . . . . . . . . . . . . 9 8 8 8 8
    `
    const HACKER_ALEGRE = img`
        . . 5 5 . . . . f f f 6 . 5 5 9 9 9 9 9 9 9 9 9 9 9 9 . . . . .
        . . f 6 . . f f f f f 6 . f 6 f f f f f f f f f f f f . . . . .
        . . . f 6 . f f f f f f 6 f 6 f f 6 6 6 6 f f f f f f . . . . .
        . . . . f f f f f f f f 6 f 6 f f f 4 4 4 4 4 f f f f . . . . .
        . . . . . f f f f f f f f 6 . f f f e e e f f f f f f . 4 . 4 .
        . . . . . f f f f f f f f 6 . f f 7 7 7 7 f f f f f f 4 6 6 6 4
        . . . . f f f f f f f f f 6 . f f 6 6 6 6 6 6 f f f f 6 6 7 6 6
        . . e e e e f f f f f f f f 6 . f f f f f f f f f f f 4 6 6 6 4
        . . e e e e 9 f f f f f f f 6 . . . . . 9 9 . . . . . . 4 . 4 .
        . . 9 e e e 9 f f f f f f f f 6 . . 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . 9 e e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f f f f f f f 5 5
        . . 9 9 e e 9 f f f f f f f 5 5 5 5 5 5 5 5 5 f 1 f 8 f 7 7 5 5
        . . . 9 e 9 f f f f f f f f f 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9 9
        . . . e e e e e e e e f f f f f . . . . . . 9 . . . . 9 8 8 8 8
        . . . . . . . . f . f f f f f f 9 . . 9 e 9 . . . . . 9 9 9 9 9
        . f . f . . . . f . e e e f f f . . 9 e e e 9 . . . . 9 8 8 8 8
        . 1 1 1 1 . . . f . 1 1 1 f f f . . 9 e e e 9 . . . . 9 9 9 9 9
        1 1 f 1 1 1 . f f f f f f e e e e e . 9 e e 9 . . . . 9 8 8 8 8
        9 e e e e 9 . 9 . . . 9 . 1 1 1 1 1 . 9 9 9 . . . . . 9 9 9 9 9
        . 9 9 9 9 . . . . . . . . . . . . . . . . . . . . . . 9 8 8 8 8
    `
    // los tres colores de los papeles de la tarjeta, de la paleta del estudio de la plantilla: madera,
    // azul claro, turquesa
    const COLORES_TARJETA = hex`c58a4c7fd4ff2ee6d6`
    let paletaTarjeta: Buffer = null

    // Paleta de tarjeta = paleta del sector con CUERPO_PAQUETE 5, BORDE_PAQUETE 6 y ESPECIAL 14 cambiados por los
    // colores de la figura. Solo mientras una tarjeta tapa el campo (SectorSeguro, Final y núcleo perdido desde
    // Valores.PERDIDO_FIGURA_MS): entonces no hay paquetes, y el panel, la consola, los anillos y los textos nunca usan
    // estos tres papeles. Un solo buffer de 48 bytes que se llena al cambiar, nunca en cada imagen. Con CAMBIAR_PALETAS
    // en false se queda S1 y la figura sale con los colores de S1 (se reconoce, pero con otros colores).
    export function ponerPaletaTarjeta(sector: number): void {
        if (!paletaTarjeta) paletaTarjeta = control.createBuffer(48)
        const b = sector == 2 ? PALETA_S2 : sector == 3 ? PALETA_S3
            : sector == 4 ? PALETA_S4 : sector == 5 ? PALETA_S5 : PALETA_S1
        for (let i = 0; i < 48; i++) paletaTarjeta[i] = b[i]
        for (let k = 0; k < 3; k++) {
            const pos = 3 * (k == 0 ? CUERPO_PAQUETE : k == 1 ? BORDE_PAQUETE : ESPECIAL)
            paletaTarjeta[pos] = COLORES_TARJETA[3 * k]; paletaTarjeta[pos + 1] = COLORES_TARJETA[3 * k + 1]
            paletaTarjeta[pos + 2] = COLORES_TARJETA[3 * k + 2]
        }
        usarPaleta(paletaTarjeta)
    }

    // El Calliope Hacker en su escritorio sobre una tarjeta, con la esquina de arriba a la izquierda en (x, y): 32 x 20
    // con el rectángulo ACENTO_OSCURO. alegre: brazos arriba (final). alarma: el código del monitor se pone rojo
    // (núcleo perdido, sin moverse). tMs: el cursor de 2 px detrás de la línea de código turquesa cambia una vez por
    // segundo (Valores.HACKER_CURSOR_MS, no más rápido para cuidar la vista); en la alarma no hay cursor.
    export function dibujarHackerTarjeta(x: number, y: number,
        alegre: boolean, alarma: boolean, tMs: number): void {
        const s = screen
        s.fillRect(x, y, HACKER_ANCHO, HACKER_ALTO, ACENTO_OSCURO)
        s.drawTransparentImage(alegre ? HACKER_ALEGRE : HACKER_SENTADO, x, y)
        if (alarma) {
            s.fillRect(x + 17, y + 2, 4, 1, PELIGRO); s.fillRect(x + 18, y + 3, 5, 1, PELIGRO)
            s.fillRect(x + 18, y + 4, 3, 1, PELIGRO)
            s.fillRect(x + 17, y + 6, 6, 1, PELIGRO)
        } else if (Math.idiv(tMs, Valores.HACKER_CURSOR_MS) % 2 == 0) s.fillRect(x + 22, y + 4, 2, 1, BLANCO)
    }

    // ---------------------------------------------------------------- paquetes y bloques del firewall
    // Texto de un paquete o de un bloque, centrado en cx (font8, 6 px por letra, nunca más de tres letras): normal,
    // sonda, split y cifras de 8 bits en blanco; letra hex en amarillo; espejo «~7»; XOR «7^5» con un «^» amarillo;
    // doble «9|3» (el número activo en blanco, el segundo y la raya apagados; tras el primer acierto solo el segundo
    // número, en blanco).
    function imprimirEtiqueta(cx: number, y: number, tipo: number,
        valor: number, aux: number, aciertos: number): void {
        const s = screen, f = image.font8
        if (tipo == Paquete.Hex) { s.print(letraHex(valor), cx - 3, y, AMARILLO, f); return }
        if (tipo == Paquete.Espejo) {
            const a = textoNum(valor), x = cx - 3 * (a.length + 1)
            s.print("~", x, y, BLANCO, f)
            s.print(a, x + 6, y, BLANCO, f)
            return
        }
        if (tipo == Paquete.Xor || (tipo == Paquete.Doble && aciertos == 0)) {
            const a = textoNum(valor), b = textoNum(aux),
                x = cx - 3 * (a.length + b.length + 1), xb = x + 6 * a.length
            const esXor = tipo == Paquete.Xor
            s.print(a, x, y, BLANCO, f)
            s.print(esXor ? "^" : "|", xb, y, esXor ? AMARILLO : APAGADO, f)
            s.print(b, xb + 6, y, esXor ? BLANCO : APAGADO, f)
            return
        }
        const a = textoNum(tipo == Paquete.Doble ? aux : valor)
        s.print(a, cx - 3 * a.length, y, BLANCO, f)
    }

    // Paquete de 22 x 12 en (x, y). aviso = está en la zona de aviso y el parpadeo está en su fase encendida (quien
    // llama lo hace parpadear cada 250 ms); lenta = la cámara lenta está activa (borde amarillo). Split: borde amarillo
    // con dos muescas por lado (se reconoce por la forma, no solo por el color). Potenciadores: icono y número en tinta
    // sobre el cuerpo BIT_ENCENDIDO (el icono en x + 2, y + 3; el número desde x + 9).
    export function dibujarPaquete(x: number, y: number, tipo: number, valor: number, aux: number, aciertos: number,
        aviso: boolean, lenta: boolean): void {
        const s = screen
        const esPotenciador = tipo >= Paquete.Pem && tipo <= Paquete.Autobit
        const cuerpo = tipo == Paquete.Espejo || tipo == Paquete.Xor
            ? ESPECIAL : esPotenciador ? BIT_ENCENDIDO : CUERPO_PAQUETE
        const esSplit = tipo == Paquete.Split
        s.fillRect(x, y, Valores.ANCHO_PAQUETE, Valores.ALTO_PAQUETE, cuerpo)
        s.drawRect(x, y, Valores.ANCHO_PAQUETE, Valores.ALTO_PAQUETE,
            aviso ? PELIGRO : lenta || esSplit ? AMARILLO : BORDE_PAQUETE)
        if (esSplit) {
            const r = x + Valores.ANCHO_PAQUETE - 1, b = y + Valores.ALTO_PAQUETE - 1
            s.setPixel(x + 7, y, cuerpo); s.setPixel(x + 14, y, cuerpo)
            s.setPixel(x + 7, b, cuerpo); s.setPixel(x + 14, b, cuerpo)
            s.setPixel(x, y + 4, cuerpo); s.setPixel(x, y + 7, cuerpo)
            s.setPixel(r, y + 4, cuerpo); s.setPixel(r, y + 7, cuerpo)
        }
        if (esPotenciador) {
            s.drawTransparentImage(
                tipo == Paquete.Pem ? IMG_PEM : tipo == Paquete.CamaraLenta ? IMG_RELOJ : IMG_CANDADO, x + 2, y + 3)
            s.print(textoNum(valor), x + 9, y + 2, TINTA, image.font8)
            return
        }
        imprimirEtiqueta(x + 11, y + 2, tipo, valor, aux, aciertos)
    }

    // Bloque del firewall de 24 x 12: cuerpo ACENTO_OSCURO, borde ACENTO; el bloque activo parpadea en amarillo
    // (parpadeo = fase encendida); el número sigue la misma regla que en los paquetes. tipo Paquete.Ninguno = silueta
    // sin número (escena 6 de la intro).
    export function dibujarBloque(x: number, y: number, tipo: number, valor: number, aux: number,
        activo: boolean, parpadeo: boolean): void {
        screen.fillRect(x, y, Valores.ANCHO_BLOQUE, Valores.ALTO_BLOQUE, ACENTO_OSCURO)
        screen.drawRect(x, y, Valores.ANCHO_BLOQUE, Valores.ALTO_BLOQUE, activo && parpadeo ? AMARILLO : ACENTO)
        if (tipo != Paquete.Ninguno) imprimirEtiqueta(x + 12, y + 2, tipo, valor, aux, 0)
    }

    // Borde de llamas sobre el muro: una línea PELIGRO de 1 px en y y dientes de 2 px hacia arriba cada 6 px (con
    // Valores.AHORRO >= 2 solo la línea)
    export function dibujarLlamas(x0: number, w: number, y: number): void {
        screen.fillRect(x0, y, w, 1, PELIGRO)
        if (Valores.AHORRO >= 2) return
        for (let x = x0 + 2; x < x0 + w; x += Valores.LLAMAS_DX) {
            screen.fillRect(x, y - Valores.LLAMAS_DIENTE, 1, Valores.LLAMAS_DIENTE, PELIGRO)
        }
    }

    // ---------------------------------------------------------------- núcleo, línea del núcleo, celdas, indicadores
    // pulso = tanto por mil (0 a 1000) del pulso de 1000 ms, como en Animacion; el disco cambia de radio 2 a 3 y
    // vuelve, siguiendo una onda triangular

    // Núcleo: tres anillos de radio 10, 7 y 4; los de fuera se apagan primero (MARCO); peligro = impacto en el núcleo
    // (anillos rojos 300 ms); disco ACENTO, rojo si no quedan anillos.
    export function dibujarNucleo(cx: number, cy: number, anillos: number, pulso: number, peligro: boolean): void {
        for (let k = 0; k < Valores.NUCLEO_MAX; k++)
            screen.drawCircle(cx, cy, Valores.RADIOS_NUCLEO[k],
                peligro ? PELIGRO : k >= Valores.NUCLEO_MAX - anillos ? BRILLO_NUCLEO : MARCO)
        screen.fillCircle(cx, cy, Animacion.triangulo(pulso, 1000) >= 500 ? 3 : 2, anillos > 0 ? ACENTO : PELIGRO)
    }

    // Línea del núcleo: 2 px ACENTO en y e y + 1. Pulso: dos trazos BRILLO_NUCLEO de 8 px corren desde el puerto (x 80)
    // hacia los bordes en los primeros 300 ms del ciclo. Puerto cerrado: trazos PELIGRO, 4 px de color y 2 px de hueco.
    export function dibujarLineaNucleo(y: number, cerrado: boolean, pulso: number): void {
        const s = screen
        if (cerrado) {
            s.fillRect(0, y, 160, 2, TINTA)
            for (let x = 0; x < 160; x += Valores.CIERRE_TRAZO + Valores.CIERRE_HUECO) {
                s.fillRect(x, y, Valores.CIERRE_TRAZO, 2, PELIGRO)
            }
            return
        }
        s.fillRect(0, y, 160, 2, ACENTO)
        const recorrido = Math.idiv(Valores.PULSO_RECORRIDO_MS * 1000, Valores.PULSO_NUCLEO_MS) // 300 por mil
        if (pulso >= recorrido) return
        const d = Math.idiv(Valores.PUERTO_X * pulso, recorrido)
        s.fillRect(Valores.PUERTO_X + d, y, Valores.PULSO_NUCLEO_TRAZO, 2, BRILLO_NUCLEO)
        s.fillRect(Valores.PUERTO_X - d - Valores.PULSO_NUCLEO_TRAZO, y, Valores.PULSO_NUCLEO_TRAZO, 2, BRILLO_NUCLEO)
    }

    // Celdas de los bits; y = borde de arriba de la consola (94; en el tutorial 86; en la escena 5 de la intro 60):
    // celdas en y + 1, flechas en y + 15. 4 bits: celda k (0 = bit 8) en x 38 + 20 k, 16 x 12, cifra en x + 5. 8 bits:
    // x 36 + 13 k (+4 desde k = 4), 12 x 12, cifra en x + 3; el nibble alto en amarillo (encendido: cuerpo amarillo,
    // cifra en tinta), un corchete ACENTO sobre el nibble activo y las flechas del otro nibble apagadas. Autobit:
    // candado sobre la celda 8 (4 bits, en x + 10) o en lugar de las cifras del nibble alto (8 bits: en una celda
    // de 12 px no cabe junto a la cifra). temblorCierre (+1 o -1) mueve las celdas, no las flechas.
    export function dibujarCeldas(patron: number, ochoBits: boolean, nibble: number, autobit: boolean,
        temblorCierre: number, y: number): void {
        const s = screen, n = ochoBits ? 8 : 4, cy = y + 1
        const w = ochoBits ? Valores.CELDA8_ANCHO : Valores.CELDA4_ANCHO
        for (let k = 0; k < n; k++) {
            const bit = n - 1 - k, encendido = ((patron >> bit) & 1) != 0, esAlto = ochoBits && k < 4
            const x = ochoBits ? Valores.CELDA8_X0 + Valores.CELDA8_DX * k + (k >= 4 ? Valores.CELDA8_HUECO : 0)
                : Valores.CELDA4_X0 + Valores.CELDA4_DX * k
            const xs = x + temblorCierre
            s.fillRect(xs, cy, w, Valores.CELDA_ALTO, encendido ? (esAlto ? AMARILLO : BIT_ENCENDIDO) : TINTA)
            s.drawRect(xs, cy, w, Valores.CELDA_ALTO, encendido ? BLANCO : MARCO)
            const conCandado = autobit && (ochoBits ? esAlto : k == 0)
            if (conCandado && ochoBits) {
                s.drawTransparentImage(encendido ? IMG_CANDADO : IMG_CANDADO_AMARILLO, xs + 4, cy + 4)
            } else {
                s.print(textoNum(1 << (bit & 3)),
                    xs + (ochoBits ? Valores.CELDA8_CIFRA_DX : Valores.CELDA4_CIFRA_DX),
                    cy + Valores.CELDA_CIFRA_DY, encendido ? TINTA : esAlto ? AMARILLO : APAGADO, image.font8)
                if (conCandado) s.drawTransparentImage(encendido ? IMG_CANDADO : IMG_CANDADO_AMARILLO, xs + 10, cy + 1)
            }
            const apagada = ochoBits && (esAlto ? nibble == 0 : nibble == 1)
            s.drawTransparentImage(flecha(k & 3, apagada),
                x + (ochoBits ? Valores.FLECHA8_DX : Valores.FLECHA4_DX), y + 15)
        }
        if (ochoBits) {
            s.fillRect(nibble == 1 ? Valores.CELDA8_X0
                : Valores.CELDA8_X0 + 4 * Valores.CELDA8_DX + Valores.CELDA8_HUECO, y,
                3 * Valores.CELDA8_DX + Valores.CELDA8_ANCHO, 1, ACENTO)
        }
    }

    // Indicadores, de (146, 96) a (157, 118): reloj de la cámara lenta (149, 97) + barra (146, 104, 12, 2); candado del
    // autobit (149, 110) + barra (146, 117, 12, 2). Barras amarillas sobre MARCO; ancho = 12 x resto / total.
    export function dibujarIndicadores(x: number, y: number, lentaMs: number, autobitMs: number): void {
        if (lentaMs > 0) barraIndicador(IMG_RELOJ_AMARILLO, x, y, lentaMs, Valores.CAMARA_LENTA_MS)
        if (autobitMs > 0) barraIndicador(IMG_CANDADO_AMARILLO, x, y + 13, autobitMs, Valores.AUTOBIT_MS)
    }
    function barraIndicador(ic: Image, x: number, y: number, ms: number, total: number): void {
        screen.drawTransparentImage(ic, x + 3, y + 1)
        screen.fillRect(x, y + 8, 12, 2, MARCO)
        screen.fillRect(x, y + 8, Math.idiv(12 * Math.min(ms, total) + total - 1, total), 2, AMARILLO)
    }

    // Rayo: del puerto (80, 91) al centro del paquete. Si el objetivo está justo encima del puerto, una columna recta
    // de 2 px; si no, una diagonal de 1 px BLANCO y otra de 1 px BRILLO_NUCLEO al lado. dibujarRayoDesde: lo mismo
    // desde cualquier punto (intro).
    export function dibujarRayo(x1: number, y1: number): void {
        dibujarRayoDesde(Valores.PUERTO_X, Valores.PUERTO_Y, x1, y1)
    }
    export function dibujarRayoDesde(x0: number, y0: number, x1: number, y1: number): void {
        if (x1 >= x0 - 1 && x1 <= x0) { screen.fillRect(x0 - 1, y1, 2, y0 - y1 + 1, BLANCO); return }
        screen.drawLine(x0, y0, x1, y1, BLANCO)
        screen.drawLine(x0 + 1, y0, x1 + 1, y1, BRILLO_NUCLEO)
    }

    // ---------------------------------------------------------------- lluvia de datos y núcleo hexagonal
    // Lluvia de datos en «columnas» columnas (x = 6 + k * (156 / columnas); con 12 columnas, x = 6 + 13 k). Cada
    // columna es una cola de cinco letras «0» o «1» (font8) que cae a «velocidad» px/s; la de abajo con colorCabeza,
    // las demás con colorCola. El desfase de cada columna sale de semilla; las letras cambian cada 300 ms; solo se
    // dibujan letras que caben enteras entre y0 e y1. exclamacion > 0: una de cada «exclamacion» columnas lleva un «!»
    // abajo (alarma de la escena 3 de la intro).
    export function dibujarLluvia(columnas: number, velocidad: number,
        t: number, colorCabeza: number, colorCola: number, semilla: number,
        y0: number = 0, y1: number = 120, exclamacion: number = 0): void {
        const s = screen, dx = Math.idiv(156, columnas), alturaRecorrido = y1 - y0 + 8 * Valores.LLUVIA_COLA
        const ch = Math.idiv(t, Valores.LLUVIA_LETRA_MS)
        for (let i = 0; i < columnas; i++) {
            const h = ((i + 1) * 97 + semilla * 31) & 255      // número revuelto de cada columna
            const v = velocidad + Math.idiv(velocidad * (h & 7), 28) // hasta un 25 % más rápida según la columna
            const yh = y0 + (Math.idiv(t * v, 1000) + h * 3) % alturaRecorrido
            const x = Valores.LLUVIA_X0 + dx * i
            for (let k = 0; k < Valores.LLUVIA_COLA; k++) {
                const y = yh - 8 * k
                if (y < y0 || y > y1 - 8) continue
                const c = k == 0 && exclamacion > 0 && i % exclamacion == 0 ? "!"
                    : ((h + ch * 3 + k * 5 + (ch >> 1) * k) & 2) ? "1" : "0"
                s.print(c, x, y, k == 0 ? colorCabeza : colorCola, image.font8)
            }
        }
    }

    // Núcleo hexagonal de la intro: hexágono con una punta arriba y radio r (6 líneas, ACENTO), anillos 10/7/4 (más
    // pequeños si r < 12) como el núcleo del juego (enteros BRILLO_NUCLEO, perdidos MARCO, todos PELIGRO en un
    // impacto), disco ACENTO de radio 2 a 4 (pulso).
    export function dibujarNucleoHexagonal(cx: number, cy: number, r: number, anillos: number, pulso: number,
        peligro: boolean = false): void {
        const s = screen, h = Math.idiv(r * 866, 1000), q = r >> 1, c = peligro ? PELIGRO : ACENTO
        s.drawLine(cx, cy - r, cx + h, cy - q, c); s.drawLine(cx + h, cy - q, cx + h, cy + q, c)
        s.drawLine(cx + h, cy + q, cx, cy + r, c); s.drawLine(cx, cy + r, cx - h, cy + q, c)
        s.drawLine(cx - h, cy + q, cx - h, cy - q, c); s.drawLine(cx - h, cy - q, cx, cy - r, c)
        const r0 = Math.min(r - 2, 10)
        for (let k = 0; k < Valores.NUCLEO_MAX; k++)
            s.drawCircle(cx, cy, r0 - 3 * k,
                peligro ? PELIGRO : k >= Valores.NUCLEO_MAX - anillos ? BRILLO_NUCLEO : MARCO)
        s.fillCircle(cx, cy, 2 + Math.idiv(Animacion.triangulo(pulso, 1000) * 2, 1000), anillos > 0 ? ACENTO : PELIGRO)
    }
}
