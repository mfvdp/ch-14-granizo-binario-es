// Campos del juego en la memoria, encima de la memoria de la plantilla (nucleo-memoria.ts, Memoria). 32 bytes del juego
// detrás de los 56 del núcleo (ValoresJuego.TAMANO_MEMORIA = 88); posiciones a partir de Memoria.INICIO_JUEGO, little
// endian. Las funciones poner… solo cambian el buffer de trabajo; la plantilla lo escribe al terminar la partida, al
// salir por la pausa y con las iniciales. El juego solo escribe él mismo en guardarSector (fase SectorSeguro). Durante
// la partida solo se cambian campos que también puede guardar una partida interrumpida: bits de pistas, mejor oleada de
// cada sector, mejor combo, paquetes acertados y paleta del título.
//
//  pos tam. campo
//    0  1   sector desbloqueado más alto, 1..5 (0 en una memoria vacía = 1)
//    1  1   sectores superados: bit k-1 para el sector k; bit 5 = todos superados (sector 5 superado)
//    2  2   bits de las pistas 0..11 (Valores.BP_*), U16
//    4  4   récord en los sectores (I32)
//    8  4   récord en el modo sin fin (I32)
//   12  2   mejor oleada del modo sin fin (U16)
//   14  1   mejor combo de las memorias viejas (U8, hasta 255; solo se lee en ellas)
//   15  1   esquema de colores (sin usar; 0 = paletas de los sectores)
//   16  4   paquetes acertados en total (I32)
//   20  5   mejor oleada de cada sector 1..5 (U8: 0 ninguna, 1..6 oleadas, 7 = llegó al firewall)
//   25  1   paleta del título (sector 1..5 de la última partida; 0 = 1)
//   26  2   récord del código del día (sin usar, U16)
//   28  2   último código del día (sin usar, U16)
//   30  2   mejor combo (U16; el combo sigue por oleadas y firewalls, todos los sectores limpios dan unos 480;
//           estos bytes estaban reservados y en 0, por eso VERSION_MEMORIA no cambió)

namespace Progreso {
    const POS_DESBLOQUEADO = 0, POS_SUPERADOS = 1, POS_PISTAS = 2, POS_RECORD_SECTORES = 4, POS_RECORD_SIN_FIN = 8
    const POS_MEJOR_OLEADA = 12, POS_MEJOR_COMBO_U8 = 14, POS_PAQUETES = 16
    const POS_OLEADA_SECTOR = 20, POS_PALETA_TITULO = 25, POS_MEJOR_COMBO = 30
    const BIT_SECTORES_HECHOS = 5

    // 1 a 5 (0 en el buffer -> 1)
    export function desbloqueado(): number {
        return Math.max(1, Math.min(Valores.SECTORES_TOTAL, Memoria.leerU8(POS_DESBLOQUEADO)))
    }
    // bit sector-1 en la posición 1
    export function superado(sector: number): boolean {
        return (Memoria.leerU8(POS_SUPERADOS) & (1 << (sector - 1))) != 0
    }
    // bit 5 (se pone junto con el sector 5)
    export function sectoresHechos(): boolean {
        return (Memoria.leerU8(POS_SUPERADOS) & (1 << BIT_SECTORES_HECHOS)) != 0
    }
    // pone el bit de superado y desbloqueado = max(desbloqueado, sector + 1) (como mucho 5); el sector 5 pone también
    // «todos superados»; no guarda
    export function marcarSuperado(sector: number): void {
        if (sector < 1 || sector > Valores.SECTORES_TOTAL) return
        let c = Memoria.leerU8(POS_SUPERADOS) | (1 << (sector - 1))
        if (sector == Valores.SECTORES_TOTAL) c |= 1 << BIT_SECTORES_HECHOS
        Memoria.escribirU8(POS_SUPERADOS, c)
        const u = Math.min(Valores.SECTORES_TOTAL, sector + 1)
        if (u > desbloqueado()) Memoria.escribirU8(POS_DESBLOQUEADO, u)
    }

    export function pistaVista(bit: number): boolean { return (Memoria.leerU16(POS_PISTAS) & (1 << bit)) != 0 }
    // solo el buffer de trabajo; se escribe con el próximo guardado (fin de partida, salida, sector seguro)
    export function marcarPista(bit: number): void {
        Memoria.escribirU16(POS_PISTAS, Memoria.leerU16(POS_PISTAS) | (1 << bit))
    }

    // Leer y poner, sin más: quien llama compara (solo quien llama sube un récord).
    export function recordSectores(): number { return Memoria.leerI32(POS_RECORD_SECTORES) }
    export function ponerRecordSectores(v: number): void { Memoria.escribirI32(POS_RECORD_SECTORES, v) }
    export function recordSinFin(): number { return Memoria.leerI32(POS_RECORD_SIN_FIN) }
    export function ponerRecordSinFin(v: number): void { Memoria.escribirI32(POS_RECORD_SIN_FIN, v) }
    export function mejorOleada(): number { return Memoria.leerU16(POS_MEJOR_OLEADA) }
    export function ponerMejorOleada(v: number): void { Memoria.escribirU16(POS_MEJOR_OLEADA, v) }
    // U16 en los bytes 30-31; una memoria vieja todavía tiene su récord en el U8 de la posición 14
    export function mejorCombo(): number {
        return Math.max(Memoria.leerU16(POS_MEJOR_COMBO), Memoria.leerU8(POS_MEJOR_COMBO_U8))
    }
    export function ponerMejorCombo(v: number): void { Memoria.escribirU16(POS_MEJOR_COMBO, Math.min(0xffff, v)) }
    export function paquetes(): number { return Memoria.leerI32(POS_PAQUETES) }
    export function sumarPaquetes(n: number): void {
        Memoria.escribirI32(POS_PAQUETES, Math.min(0x7fffffff, paquetes() + n))
    }

    // 0 a 7 (0 ninguna, 1 a 6 oleadas, 7 = llegó al firewall), sector 1 a 5
    export function mejorOleadaSector(sector: number): number {
        return sector >= 1 && sector <= Valores.SECTORES_TOTAL ? Memoria.leerU8(POS_OLEADA_SECTOR + sector - 1) : 0
    }
    export function ponerMejorOleadaSector(sector: number, w: number): void {
        if (sector >= 1 && sector <= Valores.SECTORES_TOTAL) {
            Memoria.escribirU8(POS_OLEADA_SECTOR + sector - 1, Math.max(0, Math.min(Valores.SEL_OLEADA_FW, w)))
        }
    }

    // sector 1 a 5 cuya paleta muestra el título (0 en el buffer -> 1)
    export function paletaTitulo(): number {
        return Math.max(1, Math.min(Valores.SECTORES_TOTAL, Memoria.leerU8(POS_PALETA_TITULO)))
    }
    export function ponerPaletaTitulo(sector: number): void {
        Memoria.escribirU8(POS_PALETA_TITULO, Math.max(1, Math.min(Valores.SECTORES_TOTAL, sector)))
    }

    // SectorSeguro: marcarSuperado + paleta del título del sector siguiente + un solo Memoria.guardar() (solo escribe
    // si algún byte cambió). Con él se escriben también los bits de pistas, las mejores oleadas y lo demás que cambió
    // durante la partida.
    export function guardarSector(sector: number): void {
        marcarSuperado(sector)
        ponerPaletaTitulo(Math.min(Valores.SECTORES_TOTAL, sector + 1))
        Memoria.guardar()
    }
}
