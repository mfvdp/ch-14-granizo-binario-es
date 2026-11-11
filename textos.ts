// Catálogo de textos del juego TextosJuego.catalogo: 67 claves, un texto por clave, cada fila con «// max N». Las 36
// claves base de la plantilla están en nucleo-textos.ts y no se repiten aquí. Solo letras de font8 (ASCII y Latin-1);
// nada de comillas tipográficas, rayas ni puntos suspensivos. Un marcador {0} cuenta como 3 letras.

namespace TextosJuego {
    // Mientras se juega, Juego.claveRellena añade dos filas más: «#S» (SECTOR_N) y «#W» (WAVE_CLEAN), con el número ya
    // puesto. La plantilla busca el texto de un cartel por su clave cuando lo dibuja; por eso el cartel con número
    // necesita una clave propia. Estas dos filas no son claves del catálogo.
    export const catalogo: { [clave: string]: string } = {
        // subtítulos de la intro, dos por escena (escenas 1 a 6)
        "I1A": "De noche. Todo en calma.", // max 26
        "I1B": "Hasta que salta la alarma.", // max 26
        "I2A": "El hacker nunca duerme.", // max 26
        "I2B": "Alarma. Atacan el núcleo.", // max 26
        "I3A": "Flujos de datos. Calma.", // max 26
        "I3B": "Luego todo se pone rojo.", // max 26
        "I4A": "Números caen al núcleo.", // max 26
        "I4B": "Dos anillos menos.", // max 26
        "I5A": "Cuatro bits. Un clic.", // max 22
        "I5B": "Leer. Cambiar. Disparar.", // max 24
        "I6A": "5 sectores, 5 firewalls.", // max 26
        "I6B": "Salva el núcleo.", // max 18
        // opciones del menú del título (máx. 11 letras)
        "MENU_SECTORS": "Sectores", // max 11
        "MENU_ENDLESS": "Sin fin", // max 11
        // cartel al empezar el modo sin fin, en mayúsculas como todos los carteles
        "ENDLESS_IN": "SIN FIN", // max 16
        // nombres de los sectores: página de sectores y línea «Próximo:» de la tarjeta; el panel solo muestra S1 a S5
        "SEC_1": "ACCESO", // max 11
        "SEC_2": "ARCHIVO", // max 11
        "SEC_3": "RED", // max 11
        "SEC_4": "SISTEMA", // max 11
        "SEC_5": "ZONA NÚCLEO", // max 11
        // panel y carteles (carteles: máx. 24 letras)
        "HUD_WAVE": "OL{0}", // max 5
        "SECTOR_N": "SECTOR {0}", // max 16
        "WAVE_CLEAN": "¡LIMPIO! +{0}", // max 18
        "PERFECT": "¡PERFECTO!", // max 10
        "BOSS_IN": "¡FIREWALL!", // max 14
        "BOSS_LAYER": "¡SEGUNDA CAPA!", // max 18
        "BOSS_DOWN": "¡FIREWALL ROTO!", // max 18
        "GO_CORE": "¡NÚCLEO PERDIDO!", // max 18
        // tarjeta del sector y tarjeta final
        "SC_DONE": "¡SECTOR {0} SEGURO!", // max 20
        "SC_NEXT": "Próximo:", // max 10
        "END_TITLE": "¡SISTEMA SEGURO!", // max 16
        "END_LINE": "Núcleo a salvo. ¡Bien!", // max 22
        // pistas de la primera vez: un cartel y 1,5 s en que todo va más despacio
        "HINT_HEX": "HEX: ¡A-F = 10-15!", // max 24
        "HINT_MIRROR": "ESPEJO: ¡15 - EL NÚMERO!", // max 24
        "HINT_DOUBLE": "DOBLE: ¡UNO TRAS OTRO!", // max 24
        "HINT_XOR": "XOR: ¡BITS DISTINTOS!", // max 24
        "HINT_8BIT": "B: ¡OTRO NIBBLE! x16", // max 24
        "HINT_SPLIT": "SPLIT: ¡SE PARTE EN 2!", // max 24
        "HINT_EMP": "PEM: ¡LO LIMPIA TODO!", // max 24
        "HINT_OVER": "OVERCLOCK: ¡TODO LENTO!", // max 24
        "HINT_AUTO": "AUTOBIT: ¡IZQUIERDA OK!", // max 24
        "HINT_BOSS": "¡DE IZQUIERDA A DERECHA!", // max 24
        "HINT_JAM": "FALLO: ¡PUERTO CERRADO!", // max 24
        "HINT_LEAK": "NÚCLEO: ¡-1 ANILLO!", // max 24
        // tutorial: títulos de los pasos (máx. 20), pistas (máx. 26), mensajes (máx. 18)
        "TUT_1": "Un bit", // max 20
        "TUT_1H": "IZQUIERDA: enciende el 8.", // max 26
        "TUT_2": "Fuego", // max 20
        "TUT_2H": "A dispara al paquete 8.", // max 26
        "TUT_3": "Formar números", // max 20
        "TUT_3H": "5=4+1: ARRIBA, DERECHA, A", // max 26
        "TUT_4": "Solo un bit", // max 20
        "TUT_4H": "7 = 5 + 2: ¡solo ABAJO, A!", // max 26
        "TUT_5": "El más cercano", // max 20
        "TUT_5H": "B borra. ¡Primero el 12!", // max 26
        "TUT_6": "Oleada", // max 20
        "TUT_6H": "Seis paquetes. ¡Aguanta!", // max 26
        "TUT_WRONG": "¡Patrón erróneo!", // max 18
        "TUT_MOREBITS": "¡Más de un bit!", // max 18
        "TUT_LOWEST": "¡El más cercano!", // max 18
        // página de sectores; SEL_LOCKED sale también en el sin fin cerrado (máx. 24 letras; {0} = una cifra)
        "SEL_TITLE": "Sectores", // max 12
        "SEL_LOCKED": "Completa el sector {0}", // max 24
        "SEL_KEYS": "A: Jugar   B: Volver", // max 24
        // líneas del fin de partida (etiquetas: máx. 14)
        "GO_SECTOR": "Sector", // max 9
        "GO_WAVE": "Oleada", // max 9
        "GO_NEXT": "Objetivo", // max 14
        "GO_FIREWALL": "Firewall", // max 9
        "GO_COMBO": "Combo", // max 9
    }
}
