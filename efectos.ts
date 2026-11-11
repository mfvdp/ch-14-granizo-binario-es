// Efectos de sonido, partitura de la intro y motivo del título. Espacio de nombres Efectos (Sonido es de la plantilla).
//
// Efectos: constantes Efectos.X = crearEfecto(hex`prioridad onda tramos`) = Sonido.definir(prioridad, onda, [hz0, hz1,
// ms, ...]): una onda, hasta cuatro tramos, de 880 a 2794 Hz; la plantilla añade la bajada a 0 y prepara los buffers
// para cada escalón de volumen. La prioridad y la onda van en los dos primeros bytes del hex: un solo valor por llamada
// ocupa menos memoria. Fuera de funciones solo se ejecutan crearEfecto y Sonido.definir.
//
// Se tocan con Sonido.tocar(Efectos.X); los aciertos con Efectos.sonarAcierto(grado). Así suena: cada cambio de bit
// hace clic (encendido G6 agudo, apagado D6 grave), el rayo baja (D7 -> D6), el acierto contesta con dos notas que
// suben con el grado del combo; FALLO es la sierra que baja durante la partida (NUCLEO_PERDIDO, la otra sierra que
// baja, solo suena al final).
//
// Partitura de la intro: tabla hex PARTITURA, 11 bytes por nota.

namespace Efectos {
    // byte 0 prioridad, byte 1 onda, después los tramos [hz0, hz1, ms, ...] como u16 little endian (hasta 4 tramos)
    function crearEfecto(b: Buffer): number {
        const tramos: number[] = []
        for (let o = 2; o < b.length; o += 2) tramos.push(b.getNumber(NumberFormat.UInt16LE, o))
        return Sonido.definir(b[0], b[1], tramos)
    }
    // 1 CUADRADA [1568,1568,25]
    export const BIT_ENCENDIDO = crearEfecto(hex`010f200620061900`)
    // 1 CUADRADA [1175,1175,25]
    export const BIT_APAGADO = crearEfecto(hex`010f970497041900`)
    // 1 CUADRADA [1319,988,50]
    export const BORRAR = crearEfecto(hex`010f2705dc033200`)
    // 1 CUADRADA [1046,1046,20,1568,1568,30]
    export const NIBBLE = crearEfecto(hex`010f160416041400200620061e00`)
    // 3 CUADRADA [2349,1175,30,1046,1046,40,1319,1319,50]
    export const ACIERTO_1 = crearEfecto(hex`030f2d0997041e00160416042800270527053200`)
    // 3 CUADRADA [2349,1175,30,1319,1319,40,1568,1568,50]
    export const ACIERTO_2 = crearEfecto(hex`030f2d0997041e00270527052800200620063200`)
    // 3 CUADRADA [2349,1175,30,1568,1568,40,2093,2093,50]
    export const ACIERTO_3 = crearEfecto(hex`030f2d0997041e002006200628002d082d083200`)
    // 3 CUADRADA [2349,1175,30,2093,2093,40,2637,2637,50]
    export const ACIERTO_4 = crearEfecto(hex`030f2d0997041e002d082d0828004d0a4d0a3200`)
    // 3 CUADRADA [2349,1175,30,2637,2637,40,2794,2794,50]
    export const ACIERTO_5 = crearEfecto(hex`030f2d0997041e004d0a4d0a2800ea0aea0a3200`)
    // 3 CUADRADA [2349,1175,30,2093,2093,40,2637,2637,40,2093,2093,40]
    export const BONO = crearEfecto(hex`030f2d0997041e002d082d0828004d0a4d0a28002d082d082800`)
    // 4 CUADRADA [1046,1046,50,1319,1319,50,1568,1568,50,2093,2093,80]
    export const SUBE_COMBO = crearEfecto(hex`040f1604160432002705270532002006200632002d082d085000`)
    // 4 SIERRA [1175,880,150]
    export const FALLO = crearEfecto(hex`0402970470039600`)
    // 2 CUADRADA [988,988,30,1046,1046,30,988,988,30]
    export const RECHAZO = crearEfecto(hex`020fdc03dc031e00160416041e00dc03dc031e00`)
    // 2 CUADRADA [2093,2093,30]
    export const AVISO = crearEfecto(hex`020f2d082d081e00`)
    // 5 RUIDO [1046,880,200,880,880,100]
    export const IMPACTO = crearEfecto(hex`051216047003c800700370036400`)
    // 6 SIERRA [1319,880,400,880,880,200]
    export const NUCLEO_PERDIDO = crearEfecto(hex`060227057003900170037003c800`)
    // 3 CUADRADA [1568,1976,60,1976,1568,60]
    export const SPLIT = crearEfecto(hex`030f2006b8073c00b80720063c00`)
    // 5 RUIDO [2093,1046,250,1046,1046,100]
    export const PEM = crearEfecto(hex`05122d081604fa00160416046400`)
    // 4 SENO [1568,1046,300]
    export const CAMARA_LENTA = crearEfecto(hex`0403200616042c01`)
    // 4 CUADRADA [1319,1319,40,1760,1760,40,1319,1319,40]
    export const AUTOBIT = crearEfecto(hex`040f270527052800e006e0062800270527052800`)
    // 2 CUADRADA [1319,988,60]
    export const FIN_POTENCIADOR = crearEfecto(hex`020f2705dc033c00`)
    // 5 CUADRADA [1319,1319,60,1568,1568,60,2093,2093,120]
    export const OLEADA_LIMPIA = crearEfecto(hex`050f270527053c00200620063c002d082d087800`)
    // 5 SENO [1568,1568,60,1976,1976,60,2637,2637,60,2637,2637,120]
    export const PERFECTO = crearEfecto(hex`0503200620063c00b807b8073c004d0a4d0a3c004d0a4d0a7800`)
    // 3 CUADRADA [1046,1046,60]
    export const CUENTA_ATRAS = crearEfecto(hex`030f160416043c00`)
    // 5 SIERRA [880,880,200,988,988,200,1046,1046,300]
    export const FIREWALL_ENTRA = crearEfecto(hex`050270037003c800dc03dc03c800160416042c01`)
    // 4 CUADRADA [1976,1976,40,2637,2637,60]
    export const BLOQUE = crearEfecto(hex`040fb807b80728004d0a4d0a3c00`)
    // 5 SIERRA [1046,1319,150]
    export const CAPA = crearEfecto(hex`0502160427059600`)
    // 6 SENO [1046,1046,80,1319,1319,80,1568,1568,80,2093,2637,300]
    export const FIREWALL_ROTO = crearEfecto(hex`06031604160450002705270550002006200650002d084d0a2c01`)
    // 6 CUADRADA [1568,1568,90,1976,1976,90,2349,2349,90,2637,2637,180]
    export const SECTOR_SEGURO = crearEfecto(hex`060f200620065a00b807b8075a002d092d095a004d0a4d0ab400`)
    // 4 SENO [2093,2093,60,2637,2637,120]
    export const PISTA = crearEfecto(hex`04032d082d083c004d0a4d0a7800`)
    // 6 SENO [1046,1046,120,1319,1319,120,1568,1568,120,2093,2093,400]
    export const FINAL = crearEfecto(hex`06031604160478002705270578002006200678002d082d089001`)

    // sonido de acierto del grado g del combo, 1 a 5 (empieza con los 30 ms del rayo)
    export function sonarAcierto(g: number): void {
        Sonido.tocar(g <= 1 ? ACIERTO_1 : g == 2 ? ACIERTO_2
            : g == 3 ? ACIERTO_3 : g == 4 ? ACIERTO_4 : ACIERTO_5)
    }

    // Partitura de la intro: 120 notas; los tiempos son el tiempo de la intro, de 0 a 58 000 ms. Cada nota: u16 t, u8
    // onda, u8 envolvente (0 punteada, 1 ligada), u16 Hz, u16 ms, u8 volumen / 10, u16 Hz final. La creó un programa de
    // los autores a partir de una lista legible; no la cambies a mano.
    const PARTITURA = hex`
        58020f00b807140032b807 94020f00b807140032b807 d0020f00b807140032b807 d0070f00b807140032b807 0c080f00b807140032b807 48080f00b807140032b807 100e0f00b807140032b807 4c0e0f00b807140032b807
        880e0f00b807140032b807 88130f00b807140032b807 c4130f00b807140032b807 00140f00b807140032b807 70170f01e0062c01502705 00190f01e0062c01502705 401f0301160490011e1604 34210301270590011e2705
        28230301160490011e1604 1c250301270590011e2705 10270301160490011e1604 04290301270590011e2705 f82a0301160490011e1604 ec2c0301270590011e2705 e02e0301160490011e1604 d4300301270590011e2705
        c8320f00e00696005ae006 c832120020065000462006 c2330f00270596005a2705 bc340f00e00696005ae006 b6350f00270596005a2705 b0360f00e00696005ae006 aa370f00270596005a2705 803e03012006dc05327003
        50460f0097042800329704 e0470f0097042800329704 70490f0097042800329704 004b0f0097042800329704 904c0f0097042800329704 204e0f0097042800329704 b04f0f0097042800329704 40510f0097042800329704
        0852120020067800642006 62520200e0069001467003 e457120020067800642006 3e580200e0069001467003 c05d0f009704c800329704 505f0f007003c800357003 e0600f009704c800399704 70620f007003c8003c7003
        00640f009704c8003f9704 90650f007003c800437003 20670f009704c800469704 b0680f007003c800497003 406a0f009704c8004d9704 d06b0f007003c800507003 1c700200e0062c013c1604 f8750200e0062c013c1604
        d084120070032c015a7003 d084020027059001507003 ac8a120070032c015a7003 ac8a020027059001507003 a08c0200e0062c013c1604 f88e0200e0062c013c1604 50910200e0062c013c1604 a8930200e0062c013c1604
        00960200e0062c013c1604 58980200e0062c013c1604 989e0301160490013c2006 1ca20f0016043c00501604 3ca50f0027053c00502705 5ca80f0020063c00502006 18ab03002d093c00509704 7cab0f00160428005a1604
        a4ab0f00270532005a2705 38ae03002d093c00469704 74ae0f00160428005a1604 9cae0f00270532005a2705 f4b003002d093c00469704 30b10f00270528005a2705 58b10f00200632005a2006 8ab10f00160432005a1604
        bcb10f00270532005a2705 eeb10f00200632005a2006 20b20f002d0850005a2d08 b0b303002d093c00469704 ecb30f00270528005a2705 14b40f00200632005a2006 6cb603002d093c00469704 a8b60f00270528005a2705
        d0b60f00200632005a2006 28b903002d093c00469704 64b90f00200628005a2006 8cb90f002d0832005a2d08 beb90f00160432005a1604 f0b90f00270532005a2705 22ba0f00200632005a2006 54ba0f002d0850005a2d08
        48bc0f001604a0005a1604 10bd0f002705a0005a2705 d8bd0f002006a0005a2006 a0be0f002d08a0005a2d08 68bf0f00b807a0005ab807 30c00f002006a0005a2006 f8c00f002705a0005a2705 c0c10f001604a0005a1604
        50c312002d08fa00501604 38c703011604f4013c1604 2cc903012705f401382705 2cc90f0020062800322006 20cb03012006f401332006 14cd03012d08f4012f2d08 14cd0f0020062800322006 08cf0301b807f4012bb807
        fcd003012006f401272006 fcd00f0020062800322006 f0d203012705f401222705 e4d403011604f4011e1604 e4d40f0020062800322006 ccd80f0020062800322006 50dc0300e00628001ee006 70df0300e00628001ee006
    `
    // fin de la partitura
    const BYTES_NOTA = 11

    // monta la partitura para el Flujo (partituraIntro): un Sonido.nota por nota; la plantilla las ordena y toca
    export function partituraIntro(): void {
        const s = PARTITURA
        for (let o = 0; o + BYTES_NOTA <= s.length; o += BYTES_NOTA)
            Sonido.nota(s.getNumber(NumberFormat.UInt16LE, o), s[o + 2], s[o + 3],
                s.getNumber(NumberFormat.UInt16LE, o + 4), s.getNumber(NumberFormat.UInt16LE, o + 6),
                10 * s[o + 8], s.getNumber(NumberFormat.UInt16LE, o + 9))
    }

    // remate del título: motivo de bits C6 E6 G6 C7 - B6 G6 E6 (0 = silencio)
    export const MOTIVO_TITULO = [Sonido.C6, Sonido.E6, Sonido.G6, Sonido.C7, 0, Sonido.B6, Sonido.G6, Sonido.E6]
    export const PULSO_TITULO_MS = 250
}
