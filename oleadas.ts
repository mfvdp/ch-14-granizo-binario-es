// Datos de las oleadas y de los firewalls. Solo datos y cuentas con números enteros; aparte de los literales hex no usa
// nada de MakeCode, así los programas de prueba de los autores lo pueden cargar fuera del juego.
//
// Tabla de los sectores: un literal hex, 16 bytes por oleada, las oleadas 1.1 a 5.6 en orden:
//   cantidad, v px/s, intervalo/50 ms, vmin, vmax, reparto N4 N8 H M D X S (%), tipo 1, pos 1, tipo 2, pos 2
//   (tipo = potenciador Paquete.Pem 7 / CamaraLenta 8 / Autobit 9, 0 = ninguno; pos 1..cantidad).
//   Todos los intervalos son múltiplos de 50 ms: así intervalo/50 cabe en un byte y la fila tiene 16 bytes.
// Tabla de los firewalls: 10 bytes por sector: k, capas, velocidad10 de la capa 1, velocidad10 de la capa 2, sondas,
// reparto N4 N8 H M X (%).

namespace Oleadas {
    export class DatosOleada {
        cantidad: number; v: number; intervalo: number
        vmin: number; vmax: number          // valores posibles de los paquetes normales
        reparto: number[]                   // N4, N8, H, M, D, X, S en %
        potenciadores: number[]             // [tipo, pos, tipo, pos], 0 = ninguno
        constructor() {
            this.cantidad = 0; this.v = 0; this.intervalo = 0; this.vmin = 0; this.vmax = 0
            this.reparto = [0, 0, 0, 0, 0, 0, 0]; this.potenciadores = [0, 0, 0, 0]
        }
    }
    export class DatosFirewall {
        k: number; capas: number
        velocidad10: number // px/s x 10 (capa 1)
        velocidad10C2: number // px/s x 10 de la capa 2 (sector 5: 3,5)
        sondas: boolean
        repartoTipos: number[] // N4, N8, H, M, X en %
        constructor() {
            this.k = 0; this.capas = 1; this.velocidad10 = 0; this.velocidad10C2 = 0
            this.sondas = false; this.repartoTipos = [0, 0, 0, 0, 0]
        }
    }

    const TABLA_SECTORES = hex`
        06093401076400000000000000000000 080a30010f6400000000000000000000 0a0b2c010f6400000000000000000000
        0a0c28000f6400000000000007050000 0c0d26000f6400000000000000000000 0c0e24000f6400000000000007080000
        080c28000f3c00280000000000000000 0a0d26000f3c00280000000000000000 0a0d26000f32001e1400000008060000
        0c0e24000f2d001e1900000000000000 0c0f22000f28001e1e00000007070000 0e1020000f28001e1e000000080a0000
        0a0f24000f2d000f0f19000000000000 0c1022000f28000f1419000007060000 0c1022000f23000f0f0f140000000000
        0e1120000f1e000f0f14140009070000 0e121f000f1e000a1414140008090000 10121e000f1e000a14141400070b0000
        0a0c34003f3c28000000000000000000 0c0d30007f3232000000000008060000 0c0e2e00ff282d000000000f00000000
        0e0f2c00ff1e2d000000001909080000 0e102a00ff1e2d000000001908090000 10112800ff19320000000019070b0000
        0e102800ff141e0a0a0a0a0a08070000 0e112600ff141e0a0a0a0a0a07080000 10112400ff0f1e0a0a0a0f0a09090000
        10132200ff0f1e0a0a0a0f0a070a0000 12142000ff0f1e0a0a0a0f0a080c0000 14151e00ff0f1e0a0a0a0f0a070e0907`
    const TABLA_FIREWALL = hex`
        04011e1e006400000000 05012323013200320000 06012828012800001e1e 06011919011e46000000 06021e23010f280f0f0f`
    // reparto de tipos del modo sin fin: hasta la oleada 19 como la 5.3; de la 20 a la 40 cambia poco a poco hacia la
    // meta; N8 = 100 - el resto
    const SIN_FIN_A = hex`0f1e0a0a0a0f0a`
    const SIN_FIN_B = hex`0032050f051405`
    // primera aparición de cada tipo como [sector, oleada]; índice = número del tipo; oleada 7 = firewall
    const PRIMERA_VEZ = hex`0000 0101 0201 0203 0301 0303 0403 0104 0203 0304 0107 0207`

    // valores del split: al menos dos bits encendidos; el índice sale de entre(0, 10)
    export const VALORES_SPLIT = hex`03050607090a0b0c0d0e0f`

    const ol = new DatosOleada()
    const fw = new DatosFirewall()

    function llenarOleada(o: number): DatosOleada {
        ol.cantidad = TABLA_SECTORES[o]; ol.v = TABLA_SECTORES[o + 1]; ol.intervalo = TABLA_SECTORES[o + 2] * 50
        ol.vmin = TABLA_SECTORES[o + 3]; ol.vmax = TABLA_SECTORES[o + 4]
        for (let k = 0; k < 7; k++) ol.reparto[k] = TABLA_SECTORES[o + 5 + k]
        for (let k = 0; k < 4; k++) ol.potenciadores[k] = TABLA_SECTORES[o + 12 + k]
        return ol
    }

    // sector 1 a 5, oleada 1 a 6; llena y devuelve siempre el mismo objeto (no reserva memoria en cada llamada)
    export function datosSector(sector: number, oleada: number): DatosOleada {
        const s = Math.max(1, Math.min(Valores.SECTORES_TOTAL, sector))
        const w = Math.max(1, Math.min(Valores.OLEADAS_POR_SECTOR, oleada))
        return llenarOleada(((s - 1) * Valores.OLEADAS_POR_SECTOR + w - 1) * 16)
    }

    // sector 1 a 5
    export function datosFirewallSector(sector: number): DatosFirewall {
        const o = (Math.max(1, Math.min(Valores.SECTORES_TOTAL, sector)) - 1) * 10
        fw.k = TABLA_FIREWALL[o]; fw.capas = TABLA_FIREWALL[o + 1]; fw.velocidad10 = TABLA_FIREWALL[o + 2]
        fw.velocidad10C2 = TABLA_FIREWALL[o + 3]; fw.sondas = TABLA_FIREWALL[o + 4] != 0
        for (let k = 0; k < 5; k++) fw.repartoTipos[k] = TABLA_FIREWALL[o + 5 + k]
        return fw
    }

    // oleada w >= 1 del modo sin fin
    export function datosSinFin(w: number): DatosOleada {
        ol.cantidad = Math.min(Valores.SIN_FIN_CANTIDAD_BASE + ((w / Valores.SIN_FIN_CANTIDAD_DIV) | 0),
            Valores.CANTIDAD_TOPE)
        ol.v = Math.min(Valores.SIN_FIN_V_BASE + ((w / Valores.SIN_FIN_V_DIV) | 0), Valores.V_TOPE_8BIT)
        ol.intervalo = Math.max(Valores.SIN_FIN_INTERVALO_BASE - Valores.SIN_FIN_INTERVALO_MENOS * w,
            Valores.INTERVALO_MIN)
        ol.vmin = 0; ol.vmax = Valores.N8_MAX
        const f = Math.min(Math.max(w - Valores.SIN_FIN_MEZCLA_DESDE, 0),
            Valores.SIN_FIN_MEZCLA_HASTA - Valores.SIN_FIN_MEZCLA_DESDE)
        let suma = 0
        for (let k = 0; k < 7; k++) {
            if (k == 1) continue
            const a = SIN_FIN_A[k], b = SIN_FIN_B[k]
            ol.reparto[k] = a + (((b - a) * f / (Valores.SIN_FIN_MEZCLA_HASTA - Valores.SIN_FIN_MEZCLA_DESDE)) | 0)
            suma += ol.reparto[k]
        }
        ol.reparto[1] = 100 - suma
        const m = w % 3
        // nunca un PEM en la oleada 1 (1 entre 3 da resto 1)
        ol.potenciadores[0] = m == 1 ? Paquete.CamaraLenta : m == 2 ? Paquete.Autobit : Paquete.Pem
        ol.potenciadores[1] = ol.cantidad >> 1
        ol.potenciadores[2] = 0; ol.potenciadores[3] = 0
        return ol
    }

    // firewall j del modo sin fin (j = w / 5). velocidad10 no puede guardar 2,75 px/s (j = 1): se redondea a 28.
    export function datosFirewallSinFin(j: number): DatosFirewall {
        fw.k = Math.min(Valores.SIN_FIN_BLOQUES0 + j, Valores.BLOQUES_MAX)
        fw.capas = j >= 2 ? 2 : 1
        const s100 = j >= Valores.SIN_FIN_RAPIDA_J ? Valores.SIN_FIN_VEL100_RAPIDA
            : Math.min(Valores.SIN_FIN_VEL100_BASE + Valores.SIN_FIN_VEL100_POR * j,
                Valores.SIN_FIN_VEL100_RAPIDA)
        fw.velocidad10 = ((s100 + 5) / 10) | 0
        fw.velocidad10C2 = fw.velocidad10
        fw.sondas = j >= 2
        const o = 4 * 10                                                    // reparto de tipos como en el sector 5
        for (let k = 0; k < 5; k++) fw.repartoTipos[k] = TABLA_FIREWALL[o + 5 + k]
        return fw
    }

    // sector >= 4 o modo sin fin
    export function ochoBits(modo: ModoJuego, sector: number): boolean {
        return modo == ModoJuego.SinFin || ((modo == ModoJuego.Sectores) && sector >= 4)
    }

    export function semillaOleada(sector: number, oleada: number): number {
        return Valores.SEMILLA_OLEADA_BASE + Valores.SEMILLA_OLEADA_SECTOR * sector
            + Valores.SEMILLA_OLEADA_OLEADA * oleada
    }
    export function semillaFirewall(sector: number, capa: number): number {
        return Valores.SEMILLA_FIREWALL_BASE + Valores.SEMILLA_FIREWALL_SECTOR * sector + capa
    }
    export function semillaOleadaSinFin(semillaPartida: number, w: number): number {
        const s = (semillaPartida ^ (Valores.SEMILLA_SIN_FIN_MEZCLA * w)) | 0
        return s == 0 ? 1 : s
    }

    // firewall j del modo sin fin (oleada 5 j), capa 1 o 2: sale de la semilla de la partida, como las oleadas; nunca 0
    export function semillaFirewallSinFin(semillaPartida: number, j: number, capa: number): number {
        const s = semillaOleadaSinFin(semillaPartida, Valores.SIN_FIN_FIREWALL_CADA * j) ^ semillaFirewall(0, capa)
        return s == 0 ? 1 : s
    }

    // "N" -> Paquete.Normal ... (letras de los programas de prueba: N H M D X S E O A B); otra letra -> Paquete.Ninguno
    export function tipoDeLetra(ch: string): number {
        const i = "NHMDXSEOAB".indexOf(ch)
        return i < 0 ? Paquete.Ninguno : i + 1
    }

    // [sector, oleada] de la primera aparición de un tipo, para el programa de prueba; oleada 7 = firewall
    export function primeraAparicion(tipo: number): number[] {
        const t = tipo >= 0 && tipo <= Paquete.Sonda ? tipo : 0
        return [PRIMERA_VEZ[2 * t], PRIMERA_VEZ[2 * t + 1]]
    }
}
