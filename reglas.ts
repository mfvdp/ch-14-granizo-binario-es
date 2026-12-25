// Las reglas del juego, sin imagen ni sonido: paquetes (cupo fijo), patrón, rayo, combo, puntos, núcleo, firewall,
// potenciadores, secuencia de la oleada y sucesos. No usa pantalla, música, ajustes, botones, Memoria ni Pantalla: así
// los programas de prueba de los autores pueden ejecutar este mismo archivo fuera del juego. Solo números enteros; las
// posiciones van en 1/10 000 de píxel (Q), así cualquier ritmoPct da cuentas exactas, sin restos; avanzarCiclo() no
// reserva memoria. patronPedido() y masCercano() son el único sitio donde está la regla del acierto.
//
// Relojes: el cierre, la cámara lenta y el autobit cuentan ms de verdad. La bajada de los paquetes, las apariciones,
// las sondas y la ventana del combo se escalan con ritmoPct (la pista y la cámara lenta las decide el Juego); así la
// distancia mínima dentro de un carril se mantiene también cuando todo va más despacio.
//
// La ventana del combo se para mientras no hay ningún objetivo: desde el final de una oleada (SUC_OLEADA_HECHA) o la
// caída de un firewall (SUC_FIREWALL_ROTO) hasta que se ve el primer paquete de la oleada siguiente o el firewall
// empieza a bajar (su entrada va con ritmoPct 0 y no cuenta). Dentro de una oleada también se para si no se ve ningún
// objetivo (ni paquete visible ni firewall, por ejemplo después de que un PEM vació el campo). Corre escalada con
// ritmoPct, como los paquetes (pista 30 %, cámara lenta 50 %); el resto queda en ventanaResto (ms x ritmoPct), así, con
// el ritmo normal, son exactamente 10 ms por ciclo.
//
// «En el campo» quiere decir visible (y >= la y visible: 8 en el juego, 21 en el tutorial, debajo de la franja de
// texto). La elección del objetivo, el autobit y la regla del campo vacío (en lanzarRayo) no tienen en cuenta los
// paquetes que todavía están escondidos. Las marcas de cada paquete (M_ = marca) dicen si es visible, si está en la
// zona de aviso, si es hijo de un split, si lleva la pista de los 8 bits (portador) o si es una sonda.
//
// Datos de cada suceso (SUC_ = suceso; a, b, c):
//   SUC_APARECE: índice, tipo, valor
//   SUC_ACIERTO: índice, puntos, cambios
//   SUC_FALLO, SUC_IMPACTO_FIREWALL, SUC_NUCLEO_PERDIDO: nada
//   SUC_IMPACTO: índice (o -1 = el muro del firewall), anillos que quedan
//   SUC_SPLIT: índice del padre, índice del hijo alto o -1, índice del hijo bajo o -1
//   SUC_POTENCIADOR: tipo, índice; con un PEM además la máscara de los paquetes que se deshicieron
//   SUC_OLEADA_HECHA: impactos, fallos, bono
//   SUC_BLOQUE: bloque, puntos, cambios
//   SUC_CAPA: capa nueva
//   SUC_FIREWALL_ROTO: bono del firewall, bono final (0 o 1000), sondas quitadas
//   SUC_GRADO: grado 1 a 4
//   SUC_BIT: bits cambiados, 1 = encendido, patrón
//   SUC_NIBBLE: nibble
//   SUC_AVISO: índice
//   SUC_FIN_POTENCIADOR: tipo
//   SUC_SONDA: índice, valor, carril
//   SUC_RECHAZO: 0 = campo vacío, 1 = bit bloqueado por el autobit
//   SUC_PRIMERA: bit de pista Valores.BP_*, tipo de paquete o 0, índice o -1
//   SUC_POTENCIADOR_PERDIDO: índice, tipo; el potenciador llegó al núcleo y se deshizo sin efecto y sin quitar anillo
//
// Los índices de los paquetes quitados en un ciclo se pueden leer (carril, y) hasta el ciclo siguiente: un hueco
// liberado solo se vuelve a usar en el mismo ciclo si no queda ningún otro libre. Si la cola de sucesos (16) está
// llena, los sucesos nuevos se pierden; el programa de prueba de los autores comprueba que eso no pasa nunca.

namespace Reglas {
    export const SUC_APARECE = 1, SUC_ACIERTO = 2, SUC_FALLO = 3, SUC_IMPACTO = 4, SUC_SPLIT = 5, SUC_POTENCIADOR = 6
    export const SUC_OLEADA_HECHA = 7, SUC_BLOQUE = 8, SUC_CAPA = 9, SUC_FIREWALL_ROTO = 10, SUC_IMPACTO_FIREWALL = 11
    export const SUC_NUCLEO_PERDIDO = 12, SUC_GRADO = 13, SUC_BIT = 14, SUC_NIBBLE = 15, SUC_AVISO = 16
    export const SUC_FIN_POTENCIADOR = 17, SUC_SONDA = 18,
        SUC_RECHAZO = 19, SUC_PRIMERA = 20, SUC_POTENCIADOR_PERDIDO = 21
    // índice que devuelve masCercano() para el bloque activo del firewall (los paquetes son 0 .. CUPO_PAQUETES-1)
    export const OBJETIVO_FIREWALL = Valores.CUPO_PAQUETES

    const N = Valores.CUPO_PAQUETES
    const SUC_MAX = 16
    const Q = 10000                                                     // unidad de posición: 1/10 000 px
    const M_VISIBLE = 1, M_AVISO = 2, M_HIJO = 4, M_PORTADOR = 8, M_SONDA = 16
    const SIN_PARADA = -1000
    // bit de pista de cada tipo de paquete (número en Paquete), 255 = ninguno
    const PISTA_DE = hex`ffff000102030506070809ff`

    // los paquetes, como listas paralelas (p = paquete; la posición i de cada lista es el mismo paquete)
    let pTipo: number[] = [], pValor: number[] = []
    let pAux: number[] = [], pCarril: number[] = [], pYq: number[] = []
    let pV: number[] = [], pAciertos: number[] = [], pMarcas: number[] = [], pParada: number[] = []
    // secuencia de la oleada, preparada al empezar la oleada (o = oleada): tipo, valor, aux, carril; oPareja 1 =
    // aparece junto con la entrada de antes (pareja)
    let oTipo: number[] = [], oValor: number[] = [], oAux: number[] = []
    let oCarril: number[] = [], oPareja: number[] = []
    // bloques del firewall (b = bloque)
    let bTipo: number[] = [], bValor: number[] = [], bAux: number[] = [], bEntero: number[] = []
    let sucesos: number[] = []
    let sucInicio = 0, sucCantidad = 0, sucPerdidos = 0

    let modoPartida = 0, semillaPartida = 1, sectorAct = 1, oleadaAct = 1
    let pat = 0, nib = 0, en8Bits = false, cierre = 0, comboN = 0
    let gradoN = 0, ventanaN = 0, cambios = 0, puntosN = 0, anillosN = 3
    let impactos = 0, fallos = 0, aciertosN = 0, mejorComboN = 0
    let impactoY = Valores.IMPACTO_Y, avisoY = Valores.AVISO_Y
    let conGuion = false, primeras = 0, portadorPendiente = false, liberados = 0
    // ventanaEspera: 0 corre, 1 parada, 2 parada hasta que se vea un paquete
    let visibleY = Valores.VISIBLE_Y, ventanaEspera = 0, ventanaResto = 0
    let azarActual: Azar.Generador = null, azarCapa1: Azar.Generador = null,
        azarCapa2: Azar.Generador = null
    let totalOleada = 0, aparecidos = 0, acumAparicion = 0, esperaAparicion = 0
    let intervaloOleada = 0, vOleada = 0, oleadaActiva = false, finAvisado = true
    let hayFirewall = false, firewallYq = 0, bloquesN = 0, capaN = 0
    let capas = 1, firewallVel10 = 0, firewallVel10C2 = 0
    let bloqueAct = 0, firewallNum = 1
    let haySondas = false, sondasMax = 0, sondaV = 0, sondaAcum = 0, sondaCarril = 0
    let repartoFirewall: number[] = []                                 // N4 N8 H M X del firewall actual
    let restoLentaMs = 0, restoAutobitMs = 0
    // variables de trabajo del generador (g = generador; no reservan memoria); gI = índice en la lista del split
    let gT = 0, gV = 0, gA = 0, gI = 0, gPrevio = -1, gCeros = 0, gNormales = 0, gRacha = 0
    let gMax8 = Valores.N8_MAX // valor N8 más alto de la oleada (4.1: 63, 4.2: 127)
    let enteros: number[] = []
    // Clases de valores 0 N4, 1 N8, 2 H, 3 M, 4 D, 5 X, 6 S (el orden del reparto), 7 potenciador: tipo, valor más bajo
    // y más alto (N4 usa los valores de la oleada; N8 de 16 al vmax de la oleada, gMax8; en S el valor es un índice de
    // Oleadas.VALORES_SPLIT; en D y X el aux se sortea después del valor).
    const CLASE_TIPO = hex`0101020304050600`
    const CLASE_MIN = hex`00100a0000000001`
    const CLASE_MAX = hex`0fff0f0f09090a0f`

    // Listas, una sola vez al arrancar: aquí se prepara el cupo de paquetes (así cada función de lectura contesta para
    // cualquier hueco). Las listas de la oleada, de los bloques y de los sucesos se escriben antes de leerlas
    // (generarOleada, prepararCapa, iniciarFirewall, anotar) y alcanzan su tamaño fijo la primera vez.
    export function preparar(): void {
        for (let i = 0; i < N; i++) {
            pValor[i] = 0; pAux[i] = 0; pCarril[i] = 0; pYq[i] = 0; pV[i] = 0; pAciertos[i] = 0; pMarcas[i] = 0
        }
        vaciarCampo()
        azarActual = new Azar.Generador(1)
    }

    function anotar(codigo: number, a: number, b: number, c: number): void {
        if (sucCantidad >= SUC_MAX) { sucPerdidos++; return }
        const o = ((sucInicio + sucCantidad) % SUC_MAX) * 4
        sucesos[o] = codigo; sucesos[o + 1] = a; sucesos[o + 2] = b; sucesos[o + 3] = c
        sucCantidad++
    }

    // primera vez en la partida: una vez por bit de pista, nunca con guion; el Juego mira el bit en la memoria
    function anotarPrimeraVez(bit: number, tipo: number, i: number): void {
        if (conGuion || ((primeras >> bit) & 1) != 0) return
        primeras |= 1 << bit
        anotar(SUC_PRIMERA, bit, tipo, i)
    }

    export function iniciarPartida(modo: ModoJuego, sector: number, semilla: number): void {
        modoPartida = modo; sectorAct = sector; oleadaAct = 1; semillaPartida = semilla == 0 ? 1 : semilla
        vaciarCampo()
        pat = 0; nib = 0; en8Bits = Oleadas.ochoBits(modo, sector)
        cierre = 0; comboN = 0; gradoN = 0; ventanaN = 0; cambios = 0
        puntosN = 0; anillosN = Valores.NUCLEO_MAX; impactos = 0; fallos = 0; aciertosN = 0; mejorComboN = 0
        impactoY = Valores.IMPACTO_Y; avisoY = Valores.AVISO_Y; visibleY = Valores.VISIBLE_Y
        ventanaEspera = 0; ventanaResto = 0; conGuion = false; restoLentaMs = 0; restoAutobitMs = 0
        primeras = 0; portadorPendiente = false; liberados = 0
        oleadaActiva = false; finAvisado = true; totalOleada = 0
        aparecidos = 0; hayFirewall = false; haySondas = false
        sucInicio = 0; sucCantidad = 0; sucPerdidos = 0
    }

    // tutorial: 72/50; juego: 80/58 (iniciarPartida vuelve a los valores del juego)
    export function ponerGeometria(ly: number, wy: number): void { impactoY = ly; avisoY = wy }
    // y desde la que un paquete cuenta como visible (juego 8 = Valores.VISIBLE_Y, tutorial 21 debajo de la franja de
    // texto; iniciarPartida la vuelve a poner)
    export function ponerVisibleY(y: number): void { visibleY = y }

    // ---- Generador de oleadas ----

    function patronDe(t: number, v: number, a: number, aciertos: number): number {
        if (t == Paquete.Espejo) return Valores.ESPEJO_MAX - v            // 15 - n, siempre 4 bits
        if (t == Paquete.Xor) return v ^ a
        if (t == Paquete.Doble && aciertos > 0) return a                  // primero el valor, después aux
        return v
    }

    function bitsDistintos(a: number, b: number): number {
        let x = a ^ b, n = 0
        while (x) { n += x & 1; x >>= 1 }
        return n
    }

    // valor al azar de una clase (orden: primero el valor, después aux); N4 va de menor a mayor (de la oleada)
    function sortear(clase: number, menor: number, mayor: number): void {
        gT = CLASE_TIPO[clase]; gA = 0
        gV = azarActual.entre(clase == 0 ? menor : CLASE_MIN[clase],
            clase == 0 ? mayor : clase == 1 ? gMax8 : CLASE_MAX[clase])
        if (clase == 4) {                                               // dos valores distintos
            gA = azarActual.entre(0, Valores.DOBLE_MAX - 1)
            if (gA >= gV) gA++
        } else if (clase == 5) {                                        // valor ^ aux != 0
            gA = azarActual.entre(1, Valores.XOR_MAX)
            if (gA == gV) gA = gA % Valores.XOR_MAX + 1
        } else if (clase == 6) { gI = gV; gV = Oleadas.VALORES_SPLIT[gI] }
    }

    // «+1» sin azar dentro de los valores de la clase (para arreglar un valor que rompe una regla)
    function subirUno(clase: number, menor: number, mayor: number): void {
        const a = clase == 0 ? menor : CLASE_MIN[clase],
            b = clase == 0 ? mayor : clase == 1 ? gMax8 : CLASE_MAX[clase]
        if (clase == 6) { gI = gI >= b ? a : gI + 1; gV = Oleadas.VALORES_SPLIT[gI]; return }
        gV = gV >= b ? a : gV + 1
        if (gV == gA && (clase == 4 || clase == 5)) gV = gV >= b ? a : gV + 1
    }

    function elegirClase(r: number, reparto: number[], n: number): number {
        let clase = 0, acum = reparto[0]
        while (clase < n - 1 && r >= acum) { clase++; acum += reparto[clase] }
        return clase
    }

    // Reglas fijas: como mucho un cero por cada diez paquetes normales empezados; nunca el mismo patrón pedido que el
    // paquete anterior. Regla suave: nunca tres saltos grandes seguidos (4 bits distintos, o 7 o más en 8 bits); se
    // sortea otra vez una sola vez y después se acepta.
    function incumple(normal: boolean, suave: boolean): boolean {
        if (normal && gV == 0 && gCeros + 1 > ((gNormales + 10) / 10 | 0)) return true
        const r = patronDe(gT, gV, gA, 0)
        return r == gPrevio
            || (suave && gPrevio >= 0 && gRacha >= 2 && bitsDistintos(r, gPrevio) >= (en8Bits ? 7 : 4))
    }

    function potenciadorEn(d: Oleadas.DatosOleada, pos: number): number {
        return d.potenciadores[1] == pos ? d.potenciadores[0] : d.potenciadores[3] == pos ? d.potenciadores[2] : 0
    }

    // Toda la oleada al empezar: (1) tipo, (2) valor, (3) un nuevo sorteo si rompe una regla y después el arreglo, (4)
    // carril, (5) valor del potenciador. La cantidad de sorteos solo depende de la semilla (nunca del jugador ni de los
    // bits de pistas).
    //
    // Parejas: cada Valores.PAREJA_CADA apariciones se lleva la entrada siguiente como segundo paquete: siempre normal
    // (N4 o N8 según el modo, sin sortear el tipo), en un carril a PAREJA_DISTANCIA o más del primero; nunca en el
    // sitio de un potenciador. redondos16 > 0 (primera oleada de 8 bits): los primeros redondos16 paquetes N8
    // son múltiplos de 16.
    function generarOleada(d: Oleadas.DatosOleada, semilla: number, parejas: boolean, redondos16: number): void {
        azarActual = new Azar.Generador(semilla)
        const menor = d.vmin, mayor = Math.min(d.vmax, Valores.ESPEJO_MAX)
        gMax8 = Math.min(d.vmax, Valores.N8_MAX)
        let ultimo = (semilla & 0xffff) % Valores.CARRILES, grupos = 0, segundo = false, n8 = 0
        gPrevio = -1; gRacha = 0; gCeros = 0; gNormales = 0
        totalOleada = Math.min(d.cantidad, Valores.CANTIDAD_TOPE)
        for (let j = 0; j < totalOleada; j++) {
            const potenciador = segundo ? 0 : potenciadorEn(d, j + 1)
            const clase = segundo ? (en8Bits ? 1 : 0) : elegirClase(azarActual.entre(0, 99), d.reparto, 7)
            sortear(clase, menor, mayor)
            if (potenciador == 0) {
                const normal = clase <= 1
                if (incumple(normal, true)) sortear(clase, menor, mayor)
                for (let g = 0; g < 300 && incumple(normal, false); g++) subirUno(clase, menor, mayor)
                if (clase == 1 && n8++ < redondos16) {
                    gV &= 0xf0   // 16, 32, 48 ... (>= 16: la clase 1 empieza en 16)
                    // la regla del patrón distinto se sigue cumpliendo
                    if (gV == gPrevio) gV = gV + 16 > gMax8 ? 16 : gV + 16
                }
                if (normal) { gNormales++; if (gV == 0) gCeros++ }
            }
            oPareja[j] = segundo ? 1 : 0
            if (segundo) {  // un carril a PAREJA_DISTANCIA o más del primero
                let n = 0
                for (let l = 0; l < Valores.CARRILES; l++) {
                    if (Math.abs(l - ultimo) >= Valores.PAREJA_DISTANCIA) n++
                }
                let k = azarActual.entre(0, n - 1)
                for (let l = 0; l < Valores.CARRILES; l++) {
                    if (Math.abs(l - ultimo) >= Valores.PAREJA_DISTANCIA) {
                        if (k == 0) { ultimo = l; break }
                        k--
                    }
                }
                segundo = false
            } else {
                ultimo = (ultimo + 1 + azarActual.entre(0, Valores.CARRILES - 2)) % Valores.CARRILES
                grupos++
                segundo = parejas && grupos % Valores.PAREJA_CADA == 0
                    && j + 1 < totalOleada && potenciadorEn(d, j + 2) == 0
            }
            if (potenciador != 0) {
                gT = potenciador; gA = 0; gV = azarActual.entre(Valores.POTENCIADOR_MIN, Valores.POTENCIADOR_MAX)
                for (let g = 0; g < 20 && gV == gPrevio; g++) subirUno(7, 0, 0)
            }
            const r = patronDe(gT, gV, gA, 0)
            if (gPrevio >= 0) gRacha = bitsDistintos(r, gPrevio) >= (en8Bits ? 7 : 4) ? gRacha + 1 : 0
            gPrevio = r
            oTipo[j] = gT; oValor[j] = gV; oAux[j] = gA; oCarril[j] = ultimo
        }
    }

    function empezarOleada(d: Oleadas.DatosOleada, semilla: number, parejas: boolean, redondos16: number): void {
        generarOleada(d, semilla, parejas, redondos16)
        aparecidos = 0; acumAparicion = 0; esperaAparicion = Valores.PRIMERA_APARICION_MS * 100
        intervaloOleada = d.intervalo; vOleada = d.v
        impactos = 0; fallos = 0; oleadaActiva = !conGuion
        finAvisado = false; hayFirewall = false; haySondas = false
        ventanaEspera = 2 // la ventana del combo espera al primer paquete visible
        portadorPendiente = en8Bits && ((primeras >> Valores.BP_8BIT) & 1) == 0
    }

    // oleada de un sector (semilla de Oleadas); al pasar al modo de 8 bits, patrón y nibble vuelven a 0
    export function iniciarOleada(sector: number, oleada: number): void {
        sectorAct = sector; oleadaAct = oleada
        const e = Oleadas.ochoBits(modoPartida, sector)
        if (e != en8Bits) { en8Bits = e; pat = 0; nib = 0 }
        // parejas de la 1.4 a la 3.6; la primera oleada de 8 bits (4.1) empieza sus paquetes N8 con múltiplos de 16
        const primera8 = e && oleada == 1 && !Oleadas.ochoBits(modoPartida, sector - 1)
        const indice = (sector - 1) * Valores.OLEADAS_POR_SECTOR + oleada
        empezarOleada(Oleadas.datosSector(sector, oleada), Oleadas.semillaOleada(sector, oleada),
            indice >= Valores.PAREJA_DESDE_OLEADA && indice <= Valores.PAREJA_HASTA_OLEADA,
            primera8 ? Valores.N8_REDONDOS : 0)
    }

    export function iniciarOleadaSinFin(w: number): void {
        oleadaAct = w
        if (!en8Bits) { en8Bits = true; pat = 0; nib = 0 }
        empezarOleada(Oleadas.datosSinFin(w), Oleadas.semillaOleadaSinFin(semillaPartida, w),
            w >= Valores.PAREJA_DESDE_SIN_FIN, 0)
    }

    // ---- Firewall ----

    // sectores: sector 1 a 5; sin fin: sector = número j del firewall (w / 5); capa 1 o 2
    export function iniciarFirewall(sector: number, capa: number): void {
        const sinFin = modoPartida == ModoJuego.SinFin
        const d = sinFin ? Oleadas.datosFirewallSinFin(sector) : Oleadas.datosFirewallSector(sector)
        firewallNum = sector
        if (!sinFin) sectorAct = sector
        azarCapa1 = new Azar.Generador(sinFin ? Oleadas.semillaFirewallSinFin(semillaPartida, sector, 1)
            : Oleadas.semillaFirewall(sector, 1))
        azarCapa2 = new Azar.Generador(sinFin ? Oleadas.semillaFirewallSinFin(semillaPartida, sector, 2)
            : Oleadas.semillaFirewall(sector, 2))
        bloquesN = Math.min(d.k, Valores.BLOQUES_MAX); capas = d.capas; firewallVel10C2 = d.velocidad10C2
        firewallVel10 = capa >= 2 ? d.velocidad10C2 : d.velocidad10
        haySondas = d.sondas
        sondasMax = sinFin && sector >= Valores.SIN_FIN_RAPIDA_J ? Valores.SONDAS_MAX_SIN_FIN : Valores.SONDAS_MAX
        sondaV = sinFin ? Oleadas.datosSinFin(Valores.SIN_FIN_FIREWALL_CADA * sector).v
            : Oleadas.datosSector(sector, Valores.OLEADAS_POR_SECTOR).v
        sondaAcum = 0; sondaCarril = 0
        for (let k = 0; k < 5; k++) repartoFirewall[k] = d.repartoTipos[k]
        impactos = 0; fallos = 0
        oleadaActiva = false
        hayFirewall = true
        prepararCapa(capa)
    }

    // bloques de una capa: tipos según el reparto (N4 N8 H M X), valores N4 de 1 a 15, nunca dos patrones
    // pedidos iguales seguidos
    function prepararCapa(capa: number): void {
        capaN = capa
        azarActual = capa >= 2 ? azarCapa2 : azarCapa1
        gMax8 = Valores.N8_MAX // bloques N8 del firewall de 16 a 255
        let previo = -1
        for (let s = 0; s < Valores.BLOQUES_MAX; s++) {
            bEntero[s] = 0
            if (s >= bloquesN) continue
            const k = elegirClase(azarActual.entre(0, 99), repartoFirewall, 5)
            const clase = k == 4 ? 5 : k                                   // X es la clase 5 en sortear()
            sortear(clase, 1, Valores.ESPEJO_MAX)
            for (let g = 0; g < 300 && patronDe(gT, gV, gA, 0) == previo; g++) {
                subirUno(clase, 1, Valores.ESPEJO_MAX)
            }
            previo = patronDe(gT, gV, gA, 0)
            bTipo[s] = gT; bValor[s] = gV; bAux[s] = gA; bEntero[s] = 1
        }
        bloqueAct = 0
        firewallYq = Valores.FIREWALL_Y0 * Q
    }

    function siguienteBloque(): void {
        bloqueAct = 0
        while (bloqueAct < bloquesN && !bEntero[bloqueAct]) bloqueAct++
    }

    // el muro toca el núcleo: los bloques que quedan se barajan (Fisher-Yates con la semilla), el muro vuelve a y 10 y
    // el activo es el de más a la izquierda
    function barajar(): void {
        let n = 0
        for (let s = 0; s < bloquesN; s++) if (bEntero[s]) enteros[n++] = s
        for (let k = n - 1; k > 0; k--) {
            const s = enteros[k], q = enteros[azarActual.entre(0, k)]
            const t = bTipo[s], v = bValor[s], a = bAux[s]
            bTipo[s] = bTipo[q]; bValor[s] = bValor[q]; bAux[s] = bAux[q]
            bTipo[q] = t; bValor[q] = v; bAux[q] = a
        }
        firewallYq = Valores.FIREWALL_Y0 * Q
        siguienteBloque()
    }

    function romperFirewall(): void {
        hayFirewall = false; haySondas = false
        const sinFin = modoPartida == ModoJuego.SinFin
        const bono = sinFin
            ? Valores.SIN_FIN_FIREWALL_BASE + Valores.SIN_FIN_FIREWALL_POR * Valores.SIN_FIN_FIREWALL_CADA * firewallNum
            : Valores.FIREWALL_POR_SECTOR * sectorAct
        const final = !sinFin && sectorAct >= Valores.SECTORES_TOTAL ? Valores.BONO_FINAL : 0
        sumarPuntos(bono + final)
        anillosN = Valores.NUCLEO_MAX
        ventanaEspera = 1 // la ventana del combo se para hasta la oleada siguiente
        let quitados = 0                                                    // las sondas se deshacen con el muro
        for (let i = 0; i < N; i++) if (pTipo[i] != Paquete.Ninguno) { quitarPaquete(i); quitados++ }
        anotar(SUC_FIREWALL_ROTO, bono, final, quitados)
    }

    function crearSonda(): void {
        let n = 0
        for (let i = 0; i < N; i++) if (pTipo[i] != Paquete.Ninguno && (pMarcas[i] & M_SONDA)) n++
        const v = azarActual.entre(Valores.POTENCIADOR_MIN, Valores.POTENCIADOR_MAX) // valores de las sondas de 1 a 15
        let ln = (sondaCarril + 1 + azarActual.entre(0, Valores.CARRILES - 2)) % Valores.CARRILES
        if (n >= sondasMax) return
        for (let k = 0; k < Valores.CARRILES && carrilOcupado(ln, Valores.APARECE_Y * Q, -1); k++) {
            ln = (ln + 1) % Valores.CARRILES
        }
        if (carrilOcupado(ln, Valores.APARECE_Y * Q, -1)) return
        const i = colocar(Paquete.Normal, v, 0, ln, sondaV, SIN_PARADA, M_SONDA)
        if (i < 0) return
        sondaCarril = ln
        anotar(SUC_SONDA, i, v, ln)
    }

    // ---- Cupo de paquetes ----

    function quitarPaquete(i: number): void { pTipo[i] = Paquete.Ninguno; liberados |= 1 << i }

    // hueco libre, mejor uno que no se haya liberado en este ciclo (su carril e y se siguen leyendo para los sucesos);
    // -1 si no hay
    function huecoLibre(): number {
        let otro = -1
        for (let i = 0; i < N; i++) {
            if (pTipo[i] == Paquete.Ninguno) {
                if (((liberados >> i) & 1) == 0) return i
                if (otro < 0) otro = i
            }
        }
        return otro
    }

    // otro paquete en este carril a menos de MIN_DISTANCIA_PX
    function carrilOcupado(ln: number, yq: number, excepto: number): boolean {
        for (let i = 0; i < N; i++) {
            if (i == excepto || pTipo[i] == Paquete.Ninguno || pCarril[i] != ln) continue
            const dy = pYq[i] - yq
            if (dy < Valores.MIN_DISTANCIA_PX * Q && dy > -Valores.MIN_DISTANCIA_PX * Q) return true
        }
        return false
    }

    function colocar(tipo: number, valor: number, aux: number, ln: number, v: number, paradaY: number,
        marcas: number): number {
        const i = huecoLibre()
        if (i < 0) return -1
        pTipo[i] = tipo; pValor[i] = valor; pAux[i] = aux
        pCarril[i] = ln; pYq[i] = Valores.APARECE_Y * Q; pV[i] = v
        pAciertos[i] = 0; pMarcas[i] = marcas; pParada[i] = paradaY
        return i
    }

    // tutorial: paquete en y -2; baja hasta paradaY y se queda (-1000 = no se para); devuelve el índice o -1
    export function crearPaquete(tipo: number, valor: number, aux: number, ln: number, v: number,
        paradaY: number): number {
        const i = colocar(tipo, valor, aux, ln, v, paradaY, conGuion ? M_VISIBLE : 0)
        if (i >= 0) anotar(SUC_APARECE, i, tipo, valor)
        return i
    }
    export function pararPaquete(i: number, y: number): void { if (i >= 0 && i < N) pParada[i] = y }
    // tutorial: lleva el paquete i a y px; por encima de la y visible cuenta como escondido (no es objetivo) hasta que
    // baja hasta ella
    export function ponerPaqueteY(i: number, y: number): void {
        if (i < 0 || i >= N) return
        pYq[i] = y * Q
        if (y >= visibleY) pMarcas[i] |= M_VISIBLE; else pMarcas[i] &= ~M_VISIBLE
    }
    // tutorial: el combo vuelve a 0 cada vez que se monta un paso (en los pasos 1 a 5 no sale «x2»)
    export function borrarCombo(): void { comboN = 0; gradoN = 0; ventanaN = 0 }
    export function ponerPatron(p: number): void { pat = p & (en8Bits ? 255 : 15) }
    export function ponerAnillos(n: number): void { anillosN = Math.max(0, Math.min(Valores.NUCLEO_MAX, n)) }
    export function vaciarCampo(): void {
        for (let i = 0; i < N; i++) { pTipo[i] = Paquete.Ninguno; pParada[i] = SIN_PARADA }
    }
    // con guion: sin oleadas y sin SUC_PRIMERA (el tutorial)
    export function ponerGuion(activo: boolean): void { conGuion = activo; if (activo) oleadaActiva = false }

    // ---- Reglas ----

    // patrón que pide el paquete: el único sitio donde está la regla del acierto
    export function patronPedido(i: number): number {
        if (i == OBJETIVO_FIREWALL) return patronDe(bTipo[bloqueAct], bValor[bloqueAct], bAux[bloqueAct], 0)
        return patronDe(pTipo[i], pValor[i], pAux[i], pAciertos[i])
    }

    // objeto visible más cercano al núcleo (la y más grande; si empatan, el carril más pequeño, y el paquete antes que
    // el muro); conPatron: solo si patronPedido() == patrón
    function buscarCercano(conPatron: boolean): number {
        let mejor = -1, mejorY = -100000, bl = 99
        for (let i = 0; i < N; i++) {
            if (pTipo[i] == Paquete.Ninguno || (pMarcas[i] & M_VISIBLE) == 0
                || (conPatron && patronPedido(i) != pat)) continue
            const y = pYq[i]
            if (y > mejorY || (y == mejorY && pCarril[i] < bl)) {
                mejor = i; mejorY = y; bl = pCarril[i]
            }
        }
        if (hayFirewall && bloqueAct < bloquesN
            && (!conPatron || patronPedido(OBJETIVO_FIREWALL) == pat) && firewallYq > mejorY) {
            mejor = OBJETIVO_FIREWALL
        }
        return mejor
    }
    // índice del objetivo o -1 (el más cercano = la y más grande; si empatan, el carril más pequeño); el bloque
    // activo es OBJETIVO_FIREWALL
    export function masCercano(): number { return buscarCercano(true) }

    // Puntos base de cada tipo de Paquete (Valores.PUNTOS_N/H/M/D/X/S, tres veces PUNTOS_POTENCIADOR, PUNTOS_BLOQUE; el
    // programa de prueba de los autores compara cada entrada con Valores):
    //   Ninguno 0, N 10, H 15, M 20, D 15, X 25, S 20, E/O/A 10, Firewall 50, Sonda 10
    const PUNTOS_DE = hex`000a0f140f19140a0a0a320a`

    function gradoDe(c: number): number {
        let t = 0
        for (let k = 0; k < Valores.GRADOS_COMBO.length; k++) if (c >= Valores.GRADOS_COMBO[k]) t = k + 1
        return t
    }

    function sumarPuntos(p: number): void { puntosN = Math.min(Valores.PUNTOS_MAX, puntosN + p) }

    // A (también directamente para las pruebas): acierto, fallo (puerto cerrado 500 ms) o rechazo (no se ve ningún
    // paquete ni firewall: regla del campo vacío, A no cuenta como fallo)
    export function lanzarRayo(): void {
        if (!hayFirewall && cantidadVisibles() == 0) { anotar(SUC_RECHAZO, 0, 0, 0); return }
        const t = masCercano()
        if (t < 0) {
            cierre = Valores.CIERRE_MS; comboN = 0; gradoN = 0; ventanaN = 0; fallos++ // los cambios no vuelven a 0
            if (hayFirewall) firewallYq += Valores.BAJADA_FIREWALL_PX * Q
            anotar(SUC_FALLO, 0, 0, 0)
            anotarPrimeraVez(Valores.BP_CIERRE, 0, -1)
            return
        }
        const bono = cambios == 1 ? Valores.BONO_BIT : 0                   // exactamente un cambio
        const fl = cambios
        cambios = 0
        comboN++; aciertosN++
        if (comboN > mejorComboN) mejorComboN = comboN
        const nt = gradoDe(comboN)
        if (nt > gradoN) anotar(SUC_GRADO, nt, 0, 0)
        gradoN = nt
        ventanaN = Valores.VENTANA_COMBO_MS; ventanaResto = 0
        const ty = t == OBJETIVO_FIREWALL ? Paquete.Bloque : pTipo[t]
        const pts = (PUNTOS_DE[ty] + bono) * (gradoN + 1)
        sumarPuntos(pts)
        if (t == OBJETIVO_FIREWALL) {
            bEntero[bloqueAct] = 0
            // nunca por encima de y 10
            firewallYq = Math.max(Valores.FIREWALL_Y0 * Q, firewallYq - Valores.EMPUJE_FIREWALL_PX * Q)
            anotar(SUC_BLOQUE, bloqueAct, pts, fl)
            siguienteBloque()
            if (bloqueAct >= bloquesN) {
                if (capaN < capas) {
                    firewallVel10 = firewallVel10C2
                    prepararCapa(capaN + 1)
                    anotar(SUC_CAPA, capaN, 0, 0)
                } else romperFirewall()
            }
            return
        }
        anotar(SUC_ACIERTO, t, pts, fl)
        if (ty == Paquete.Doble && pAciertos[t] == 0) { pAciertos[t] = 1; return } // se queda y ahora pide aux
        pAciertos[t]++
        quitarPaquete(t)
        if (ty == Paquete.Split) partir(t)
        else if (ty == Paquete.Pem) {
            let mascara = 0 // todos los paquetes se deshacen, +10 cada uno, sin combo
            for (let i = 0; i < N; i++) {
                if (pTipo[i] != Paquete.Ninguno) {
                    quitarPaquete(i); mascara |= 1 << i; sumarPuntos(Valores.PUNTOS_PEM_CADA)
                }
            }
            anotar(SUC_POTENCIADOR, ty, t, mascara)
        } else if (ty == Paquete.CamaraLenta) {
            restoLentaMs = Valores.CAMARA_LENTA_MS; anotar(SUC_POTENCIADOR, ty, t, 0)
        } else if (ty == Paquete.Autobit) {
            restoAutobitMs = Valores.AUTOBIT_MS; anotar(SUC_POTENCIADOR, ty, t, 0)
        }
    }

    // Hijos del split: bitAlto = el bit más alto, a la izquierda; el resto, a la derecha. Carril ocupado -> el
    // siguiente carril libre en la misma dirección; si no hay, no hay hijo. Un solo hueco libre en el cupo -> solo el
    // hijo de la derecha; ninguno -> ningún hijo.
    function partir(t: number): void {
        const v = pValor[t], ln = pCarril[t], y = pYq[t]
        let bitAlto = 8
        while ((v & bitAlto) == 0) bitAlto >>= 1
        let libres = 0
        for (let i = 0; i < N; i++) if (pTipo[i] == Paquete.Ninguno && ((liberados >> i) & 1) == 0) libres++
        let iAlto = -1, iBajo = -1
        if (libres >= 2) iAlto = crearHijo(bitAlto, ln == 0 ? 0 : ln - 1, -1, t)
        if (libres >= 1) iBajo = crearHijo(v - bitAlto, ln == Valores.CARRILES - 1 ? ln : ln + 1, 1, t)
        anotar(SUC_SPLIT, t, iAlto, iBajo)
    }

    function crearHijo(valor: number, ln: number, sentido: number, padre: number): number {
        while (ln >= 0 && ln < Valores.CARRILES && carrilOcupado(ln, pYq[padre], padre)) ln += sentido
        if (ln < 0 || ln >= Valores.CARRILES) return -1
        const i = colocar(Paquete.Normal, valor, 0, ln, pV[padre], SIN_PARADA, M_VISIBLE | M_HIJO)
        if (i >= 0) pYq[i] = pYq[padre]
        return i
    }

    // bits bloqueados por el autobit: la celda 8 (4 bits) o todo el nibble alto (8 bits)
    function mascaraCandado(): number { return restoAutobitMs > 0 ? (en8Bits ? 0xf0 : 8) : 0 }

    // cambia un bit del nibble activo (bit = 8/4/2/1); un bit que sujeta el autobit se rechaza (no cambia)
    export function cambiarBit(bit: number): void {
        const b = en8Bits && nib == 1 ? bit << 4 : bit
        if (b & mascaraCandado()) { anotar(SUC_RECHAZO, 1, b, 0); return }
        pat ^= b; cambios++
        anotar(SUC_BIT, b, (pat & b) != 0 ? 1 : 0, pat)
    }
    // B en el modo de 4 bits: todo apagado, cuenta 4 cambios; si no hay nada que borrar, no hace nada
    export function borrarBits(): void {
        const quedan = mascaraCandado()
        if ((pat & ~quedan) == 0) return
        const ch = pat & ~quedan
        pat &= quedan; cambios += Valores.CAMBIOS_BORRAR_4BIT
        anotar(SUC_BIT, ch, 0, pat)
    }
    // B en el modo de 8 bits: el otro nibble, cuenta 0 cambios
    export function cambiarNibble(): void {
        nib = 1 - nib; cambios += Valores.CAMBIOS_NIBBLE; anotar(SUC_NIBBLE, nib, 0, 0)
    }

    // un ciclo fijo: ms = 10; pulsados = bits de Botones, solo en el primer ciclo de cada imagen; con ritmoPct 100 todo
    // va al ritmo normal
    export function avanzarCiclo(ms: number, pulsados: number, ritmoPct: number): void {
        liberados = 0
        // primero los relojes de tiempo real: un fallo en el ciclo k acepta A otra vez en el ciclo k + 50 (500 ms)
        if (cierre > 0) cierre = Math.max(0, cierre - ms)
        // el firewall baja: la ventana vuelve a correr
        if (ventanaEspera != 0 && hayFirewall && ms > 0 && ritmoPct > 0) ventanaEspera = 0
        // solo con un objetivo visible
        if (ventanaN > 0 && ventanaEspera == 0 && (hayFirewall || cantidadVisibles() > 0)) {
            ventanaResto += ms * ritmoPct
            const d = Math.idiv(ventanaResto, 100)
            ventanaResto -= d * 100; ventanaN -= d
            if (ventanaN <= 0) { ventanaN = 0; comboN = 0; gradoN = 0 } // sin sonido
        }
        if (restoLentaMs > 0) {
            restoLentaMs = Math.max(0, restoLentaMs - ms)
            if (restoLentaMs == 0) anotar(SUC_FIN_POTENCIADOR, Paquete.CamaraLenta, 0, 0)
        }
        if (restoAutobitMs > 0) {
            restoAutobitMs = Math.max(0, restoAutobitMs - ms)
            if (restoAutobitMs == 0) anotar(SUC_FIN_POTENCIADOR, Paquete.Autobit, 0, 0)
        }
        if (pulsados) {
            if (pulsados & Botones.L) cambiarBit(8)
            if (pulsados & Botones.U) cambiarBit(4)
            if (pulsados & Botones.D) cambiarBit(2)
            if (pulsados & Botones.R) cambiarBit(1)
            if (pulsados & Botones.B) { if (en8Bits) cambiarNibble(); else borrarBits() }
            if ((pulsados & Botones.A) && cierre == 0) lanzarRayo()      // A con el puerto cerrado se pierde
        }
        // los paquetes bajan (los parados se quedan en su y de parada y en la zona de aviso siguen parpadeando)
        const visibleQ = visibleY * Q, avisoQ = avisoY * Q,
            impactoQ = impactoY * Q, f10 = Math.idiv(ms * ritmoPct, 10)
        for (let i = 0; i < N; i++) {
            const t = pTipo[i]
            if (t == Paquete.Ninguno) continue
            const oy = pYq[i], parada = pParada[i] * Q
            let ny = oy + pV[i] * f10
            if (parada > SIN_PARADA * Q && ny >= parada) ny = Math.max(oy, parada)
            pYq[i] = ny
            const f = pMarcas[i]
            if ((f & M_VISIBLE) == 0 && ny >= visibleQ) {
                pMarcas[i] |= M_VISIBLE
                if (ventanaEspera == 2) ventanaEspera = 0 // primer paquete visible: la ventana del combo corre
                const hb = PISTA_DE[t]
                if (hb != 255) anotarPrimeraVez(hb, t, i)
                if (f & M_PORTADOR) anotarPrimeraVez(Valores.BP_8BIT, t, i)
            }
            if ((f & M_AVISO) == 0 && ny >= avisoQ) { pMarcas[i] |= M_AVISO; anotar(SUC_AVISO, i, 0, 0) }
            if (ny >= impactoQ) {
                quitarPaquete(i)
                // los potenciadores no quitan anillos
                if (t >= Paquete.Pem && t <= Paquete.Autobit) anotar(SUC_POTENCIADOR_PERDIDO, i, t, 0)
                else recibirImpacto(i)
            }
        }
        // el firewall baja; una sonda cada 4 s (escalado como la bajada)
        if (hayFirewall) {
            firewallYq += Math.idiv(firewallVel10 * f10, 10)
            if (firewallYq >= impactoQ) {
                anotar(SUC_IMPACTO_FIREWALL, 0, 0, 0)
                barajar()
                recibirImpacto(-1)
            }
            if (haySondas) {
                sondaAcum += ms * ritmoPct
                if (sondaAcum >= Valores.SONDA_MS * 100) { sondaAcum -= Valores.SONDA_MS * 100; crearSonda() }
            }
        }
        // apariciones de la secuencia (la primera a los 600 ms, después cada intervalo); un carril ocupado o un
        // cupo lleno espera
        if (oleadaActiva && aparecidos < totalOleada) {
            acumAparicion += ms * ritmoPct
            if (acumAparicion >= esperaAparicion
                && !carrilOcupado(oCarril[aparecidos], Valores.APARECE_Y * Q, -1)) {
                const j = aparecidos
                const i = colocar(oTipo[j], oValor[j], oAux[j], oCarril[j], vOleada, SIN_PARADA,
                    portadorPendiente && j == 0 ? M_PORTADOR : 0)
                if (i >= 0) {
                    aparecidos++
                    acumAparicion -= esperaAparicion; esperaAparicion = intervaloOleada * 100
                    anotar(SUC_APARECE, i, oTipo[j], oValor[j])
                    if (aparecidos < totalOleada && oPareja[aparecidos]) crearSegundo(j)
                }
            }
        }
        if (oleadaActiva && !finAvisado && aparecidos >= totalOleada && cantidad() == 0) {
            finAvisado = true
            ventanaEspera = 1 // la ventana del combo se para hasta el próximo objetivo
            // bono de la oleada y un anillo de vuelta: las Reglas anotan cada punto, el Juego solo los muestra
            let bono = 0
            if (impactos == 0) {
                const sinFin = modoPartida == ModoJuego.SinFin
                bono = sinFin ? Valores.SIN_FIN_OLEADA_BASE + Valores.SIN_FIN_OLEADA_POR * oleadaAct
                    : Valores.OLEADA_LIMPIA_POR_SECTOR * sectorAct
                if (fallos == 0) bono += sinFin ? Valores.SIN_FIN_PERFECTO : Valores.PERFECTO_POR_SECTOR * sectorAct
                anillosN = Math.min(Valores.NUCLEO_MAX, anillosN + 1)
                sumarPuntos(bono)
            }
            anotar(SUC_OLEADA_HECHA, impactos, fallos, bono)
        }
        // autobit: los bits bloqueados siguen el patrón que pide el paquete más cercano o el bloque activo (no
        // cuenta como cambios)
        const lm = mascaraCandado()
        if (lm) {
            const mejor = buscarCercano(false)
            if (mejor >= 0) {
                const np = (pat & ~lm) | (patronPedido(mejor) & lm)
                if (np != pat) {
                    const ch = np ^ pat; pat = np
                    anotar(SUC_BIT, ch, (pat & ch) != 0 ? 1 : 0, pat)
                }
            }
        }
    }

    // Segundo paquete de una pareja: a la misma altura que la entrada j, en su carril o en el siguiente libre a
    // PAREJA_DISTANCIA o más de j. Si no hay carril libre o el cupo está lleno, se pierde y la oleada sigue sin él.
    function crearSegundo(j: number): void {
        const k = aparecidos
        aparecidos++
        for (let n = 0; n < Valores.CARRILES; n++) {
            const ln = (oCarril[k] + n) % Valores.CARRILES
            if (Math.abs(ln - oCarril[j]) < Valores.PAREJA_DISTANCIA
                || carrilOcupado(ln, Valores.APARECE_Y * Q, -1)) continue
            const i = colocar(oTipo[k], oValor[k], oAux[k], ln, vOleada, SIN_PARADA, 0)
            if (i >= 0) anotar(SUC_APARECE, i, oTipo[k], oValor[k])
            return
        }
    }

    function recibirImpacto(i: number): void {
        comboN = 0; gradoN = 0; ventanaN = 0; impactos++
        const antes = anillosN
        if (!Valores.SIN_PERDER_ANILLO && anillosN > 0) anillosN--
        anotar(SUC_IMPACTO, i, anillosN, 0)
        anotarPrimeraVez(Valores.BP_IMPACTO, 0, i)
        if (anillosN == 0 && antes > 0) anotar(SUC_NUCLEO_PERDIDO, 0, 0, 0)
    }

    export function patron(): number { return pat }
    export function nibble(): number { return nib }
    export function ochoBits(): boolean { return en8Bits }
    export function cierreMs(): number { return cierre }
    export function combo(): number { return comboN }
    export function grado(): number { return gradoN }                   // 0 a 4 (multiplicador = grado + 1)
    export function ventanaMs(): number { return ventanaN }
    export function cambiosDesdeAcierto(): number { return cambios }
    export function puntos(): number { return puntosN }
    export function anillos(): number { return anillosN }
    export function impactosOleada(): number { return impactos }
    export function fallosOleada(): number { return fallos }
    export function aciertosTotal(): number { return aciertosN }
    export function mejorCombo(): number { return mejorComboN }
    // cantidad de paquetes en el cupo, también los escondidos (para recorrerlos uno a uno: índices 0 a
    // Valores.CUPO_PAQUETES - 1 y hayPaquete(i))
    export function cantidad(): number {
        let n = 0
        for (let i = 0; i < N; i++) if (pTipo[i] != Paquete.Ninguno) n++
        return n
    }
    // cantidad de paquetes visibles (y >= la y visible; la usa la regla del campo vacío)
    export function cantidadVisibles(): number {
        let n = 0
        for (let i = 0; i < N; i++) if (pTipo[i] != Paquete.Ninguno && (pMarcas[i] & M_VISIBLE) != 0) n++
        return n
    }
    // la ventana del combo está parada (entre oleadas, antes de que el firewall baje o sin objetivo visible)
    export function ventanaParada(): boolean { return ventanaEspera != 0 || !(hayFirewall || cantidadVisibles() > 0) }
    export function paqueteTipo(i: number): number { return pTipo[i] }
    export function paqueteValor(i: number): number { return pValor[i] }
    export function paqueteAux(i: number): number { return pAux[i] }
    export function paqueteCarril(i: number): number { return pCarril[i] }
    // píxeles, redondeados hacia abajo (también por encima de la pantalla, donde y es negativa). Math.idiv sigue siendo
    // un número entero; a / b pondría un número nuevo en la memoria por cada paquete en cada imagen
    function aPx(q: number): number { return Math.idiv(q + 100 * Q, Q) - 100 }
    export function paqueteY(i: number): number { return aPx(pYq[i]) }
    export function paqueteAciertos(i: number): number { return pAciertos[i] }
    export function paqueteAviso(i: number): boolean { return (pMarcas[i] & M_AVISO) != 0 }
    export function hayPaquete(i: number): boolean { return pTipo[i] != Paquete.Ninguno }
    // sonda del firewall
    export function esSonda(i: number): boolean { return (pMarcas[i] & M_SONDA) != 0 }
    export function firewallActivo(): boolean { return hayFirewall }
    export function firewallY(): number { return aPx(firewallYq) }
    export function bloquesFirewall(): number { return bloquesN }
    export function capaFirewall(): number { return capaN }
    export function bloqueEntero(i: number): boolean { return bEntero[i] != 0 }
    export function bloqueValor(i: number): number { return bValor[i] }
    export function bloqueTipo(i: number): number { return bTipo[i] }
    export function bloqueAux(i: number): number { return bAux[i] }
    export function bloqueActivo(): number { return bloqueAct }
    export function oleadaHecha(): boolean { return oleadaActiva && finAvisado }
    export function cantidadAparecidos(): number { return aparecidos }
    export function cantidadOleada(): number { return totalOleada }
    // secuencia preparada de la oleada (para las pruebas): campo 0 tipo, 1 valor, 2 aux, 3 carril, 4 pareja (1 =
    // segundo paquete de una pareja) de la entrada j
    export function entradaOleada(j: number, campo: number): number {
        return campo == 0 ? oTipo[j] : campo == 1 ? oValor[j] : campo == 2 ? oAux[j]
            : campo == 3 ? oCarril[j] : oPareja[j]
    }
    export function camaraLentaMs(): number { return restoLentaMs }
    export function autobitMs(): number { return restoAutobitMs }
    export function cantidadSucesos(): number { return sucCantidad }
    // campo 0 código, 1 a, 2 b, 3 c del suceso i (0 = el más antiguo)
    export function leerSuceso(i: number, campo: number): number {
        return sucesos[((sucInicio + i) % SUC_MAX) * 4 + campo]
    }
    export function borrarSucesos(): void { sucInicio = 0; sucCantidad = 0 }
    export function sucesosPerdidos(): number { return sucPerdidos }
}
