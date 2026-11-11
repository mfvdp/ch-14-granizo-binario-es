// Plantilla: generador de números al azar con semilla (método xorshift32).
// Código puro sin órdenes de MakeCode (salvo nuevaSemilla()), así lo pueden usar también programas de prueba.
// Uso: const a = new Azar.Generador(semilla); a.siguiente(), a.entre(min, max), a.probabilidad(pormil).
// Con la misma semilla salen siempre los mismos números: así los niveles y el tutorial son siempre iguales.
// Para una partida normal se usa nuevaSemilla().

namespace Azar {
    export class Generador {
        private s: number
        constructor(semilla: number) { this.s = (semilla | 0) == 0 ? 0x9e3779b9 : (semilla | 0) }
        siguiente(): number {       // 0 .. 2^31-1
            let x = this.s
            x ^= x << 13; x ^= x >>> 17; x ^= x << 5
            this.s = x | 0
            return this.s & 0x7fffffff
        }
        entre(min: number, max: number): number { return min + this.siguiente() % (max - min + 1) }
        probabilidad(pormil: number): boolean { return this.siguiente() % 1000 < pormil }
    }
    export function nuevaSemilla(): number { return randint(1, 0x7ffffffe) } // el azar del propio aparato
}
