// Todos los valores fijos del juego (medidas, tiempos, puntos, fórmulas de las oleadas) y las enumeraciones Paquete,
// ModoJuego y Fase. Ojo: Nucleo.… son los valores base de la plantilla (archivo nucleo-valores.ts); NUCLEO_MAX,
// LINEA_NUCLEO_Y y los demás nombres con «nucleo» son el núcleo que defiendes en el juego.
//
// Este archivo no usa nada de MakeCode ni literales hex: así los programas de prueba de los autores (no están en este
// proyecto) lo pueden cargar fuera del juego.
//
// Los valores de la plantilla no se repiten aquí (están en nucleo-valores.ts: Nucleo.CICLO_MS, carteles, textos
// flotantes, tutorial, volumen, bits de los botones Botones.*).
//
// Unidades: ms, px, px/s y números de la paleta (sus nombres están en Graficos). En las Reglas, las posiciones se miden
// en diezmilésimas de píxel.

namespace Valores {
    // ---- Interruptores de prueba: el juego publicado usa los valores de abajo; cámbialos solo en una copia ----
    // > 0: alIniciarJuego(100) empieza los sectores en este sector en vez del modo sin fin
    export const PRUEBA_SECTOR: number = 0
    // > 0: empezar en la oleada 1 a 6 del sector inicial; 7 = directo al firewall
    export const PRUEBA_OLEADA: number = 0
    export const SIN_PERDER_ANILLO: boolean = false // los impactos en el núcleo no quitan anillos
    export const CAMBIAR_PALETAS: boolean = true // false: siempre la paleta S1
    // bordes de los carriles y, encima de cada paquete, el patrón que pide (en binario)
    export const VER_CARRILES: boolean = false
    // escribe en el registro del simulador (console.log) cada suceso de las Reglas (aparece, acierto, fallo, impacto)
    // con su número de ciclo
    export const REGISTRO_REGLAS: boolean = false
    export const TODO_ABIERTO: boolean = false // página de sectores: todos abiertos (solo se ve, nunca se guarda)
    // Por si el aparato va lento, dibujar menos: 0 en el juego publicado; 1 = menos chispas, línea de aviso continua y
    // pulso quieto; 2 = además media lluvia en el título y llamas del firewall sin dientes; 3 = como 2
    export const AHORRO: number = 0

    // ---- Pantalla ----
    export const ALTO_PANEL = 10, CAMPO_Y0 = 10, CAMPO_Y1 = 92, LINEA_NUCLEO_Y = 92, CONSOLA_Y = 94
    export const CARRILES = 6, ANCHO_CARRIL = 24, CARRIL_X0 = 8, ANCHO_PAQUETE = 22, ALTO_PAQUETE = 12
    export const PAQUETE_X0 = 9 // paquete en el carril L: x = PAQUETE_X0 + ANCHO_CARRIL * L
    export const APARECE_Y = -2, IMPACTO_Y = 80, AVISO_Y = 58,
        TUT_SUBIDA = 8, TUT_IMPACTO_Y = 72, TUT_AVISO_Y = 50
    export const VISIBLE_Y = 8   // desde aquí la cifra ya se ve debajo de la franja de arriba
    export const PUERTO_X = 80, PUERTO_Y = 91, RAYO_MS = 80
    export const CELDA4_X0 = 38, CELDA4_DX = 20, CELDA4_ANCHO = 16, CELDA8_X0 = 36
    export const CELDA8_DX = 13, CELDA8_HUECO = 4, CELDA8_ANCHO = 12
    export const CELDA_Y = 95, CELDA_ALTO = 12, FLECHA_Y = 109,
        NUCLEO_CX = 18, NUCLEO_CY = 106, RADIOS_NUCLEO = [10, 7, 4]
    export const CELDA4_CIFRA_DX = 5, CELDA8_CIFRA_DX = 3, CELDA_CIFRA_DY = 2 // cifra dentro de una celda
    export const FLECHA4_DX = 4, FLECHA8_DX = 2                // flecha debajo de una celda
    export const CORCHETE_Y = 94                                // corchete de 1 px sobre el nibble activo
    export const INDICADORES_X = 146, INDICADORES_Y = 96
    // líneas del campo: dos líneas de datos y la línea de aviso a trazos
    export const LINEA_DATOS_Y1 = 25, LINEA_DATOS_Y2 = 41, LINEA_AVISO_Y = 70, AVISO_TRAZO = 8, AVISO_TRAZOS = 10
    // pulso de la línea del núcleo: dos trazos de 8 px corren hacia fuera en 300 ms
    export const PULSO_NUCLEO_TRAZO = 8, PULSO_RECORRIDO_MS = 300
    // puerto cerrado: línea del núcleo a trazos, 4 px de color y 2 px de hueco
    export const CIERRE_TRAZO = 4, CIERRE_HUECO = 2

    // ---- Reglas y puntos ----
    export const CIERRE_MS = 500, VENTANA_COMBO_MS = 3500, GRADOS_COMBO = [3, 6, 10, 15], BONO_BIT = 15
    export const PUNTOS_N = 10, PUNTOS_H = 15, PUNTOS_M = 20, PUNTOS_D = 15
    export const PUNTOS_X = 25, PUNTOS_S = 20, PUNTOS_HIJO = 10
    export const PUNTOS_POTENCIADOR = 10, PUNTOS_BLOQUE = 50, PUNTOS_PEM_CADA = 10, PUNTOS_MAX = 999999
    export const PUNTOS_SONDA = 10                              // acierto en una sonda
    export const OLEADA_LIMPIA_POR_SECTOR = 100, PERFECTO_POR_SECTOR = 50
    export const FIREWALL_POR_SECTOR = 500, BONO_FINAL = 1000
    export const SIN_FIN_OLEADA_BASE = 100, SIN_FIN_OLEADA_POR = 10
    export const SIN_FIN_FIREWALL_BASE = 500, SIN_FIN_FIREWALL_POR = 50
    export const SIN_FIN_PERFECTO = 50                          // bono «¡PERFECTO!» del modo sin fin
    export const NUCLEO_MAX = 3, PRIMERA_APARICION_MS = 600, CUPO_PAQUETES = 12, MAX_CHISPAS = 24
    export const CAMBIOS_BORRAR_4BIT = 4 // B = todo apagado cuenta como 4 cambios
    export const CAMBIOS_NIBBLE = 0     // cambiar de nibble cuenta 0 cambios
    export const CAMBIOS_AUTOBIT = 0    // lo que cambia el autobit cuenta 0 cambios
    // valores del split: 3, 5, 6, 7 y de 9 a 15 (al menos dos bits encendidos); la lista está en oleadas.ts
    export const HEX_MIN = 10, HEX_MAX = 15, ESPEJO_MAX = 15, N8_MIN = 16, N8_MAX = 255

    // ---- Fases y relojes ----
    export const CUENTA_ATRAS_MS = 1500, OLEADA_HECHA_MS = 1500, FIREWALL_ENTRA_MS = 1500, FIREWALL_ROTO_MS = 1500
    // núcleo perdido: 1700 ms, así el cartel «¡NÚCLEO PERDIDO!» (Nucleo.CARTEL_MS = 1500 ms) casi lo llena
    export const SECTOR_SEGURO_MS = 2500, FINAL_MS = 3000, NUCLEO_PERDIDO_MS = 1700, TARJETA_SALTAR_MS = 600
    export const FINAL_SALTAR_MS = 1000   // tarjeta final: A o B la cierra a partir de 1000 ms
    // flotante «¡PERFECTO!» y su sonido 300 ms después del cartel de la oleada limpia
    export const PERFECTO_RETRASO_MS = 300
    export const PISTA_LENTA_MS = 1500, PISTA_LENTA_PCT = 30
    export const CAMARA_LENTA_MS = 6000, CAMARA_LENTA_PCT = 50, AUTOBIT_MS = 10000
    export const FIREWALL_Y0 = 10, ANCHO_BLOQUE = 24, HUECO_BLOQUE = 2, EMPUJE_FIREWALL_PX = 12, BAJADA_FIREWALL_PX = 6
    // el muro del firewall (su fila de bloques) tiene 12 px de alto: con su borde de arriba en y 80 toca la línea del
    // núcleo (80 + 12 = 92)
    export const ALTO_BLOQUE = 12, FIREWALL_ENTRA_Y = -14, BLOQUES_MAX = 6, FIREWALL_IMPACTO_Y = 80
    export const LLAMAS_DY = 3, LLAMAS_DX = 6, LLAMAS_DIENTE = 2                        // borde de llamas
    export const SONDA_MS = 4000, SONDAS_MAX = 2, AVISO_PARPADEO_MS = 250
    export const FIREWALL_PARPADEO_MS = 250, PULSO_NUCLEO_MS = 1000
    export const SONDAS_MAX_SIN_FIN = 3  // firewalls del modo sin fin con j >= 3
    export const IMPACTO_EFECTO_MS = 300, IMPACTO_HUNDIR_MS = 200, CONGELAR_IMPACTO_MS = 0
    export const CONGELAR_FIREWALL_MS = 60, CONGELAR_NUCLEO_PERDIDO_MS = 300
    export const TEMBLOR_IMPACTO = [200, 2], TEMBLOR_IMPACTO_FIREWALL = [300, 3]
    export const TEMBLOR_FIREWALL_ROTO = [300, 3], TEMBLOR_NUCLEO_PERDIDO = [400, 3], TEMBLOR_PEM = [150, 1]

    // ---- Efectos (CH_ = chispas) ----
    export const CH_ACIERTO = 6, CH_ACIERTO_MS = 250,
        CH_VEL_MIN = 40, CH_VEL_MAX = 80, CH_GRAVEDAD = 120
    export const CH_BLOQUE = 8, CH_BLOQUE_MS = 300, CH_IMPACTO = 10, CH_IMPACTO_MS = 300
    export const CH_FIREWALL_ROTO = 24, CH_FIREWALL_ROTO_MS = 500
    export const CH_NUCLEO = 12, CH_NUCLEO_MS = 600, CH_SPLIT = 4
    // anillos del PEM: radio 10, 20 y 30, y cada uno crece 90 px en ANILLO_PEM_MS
    export const ANILLO_PEM_MS = 400, ANILLO_PEM_R0 = 10, ANILLO_PEM_DR = 10, ANILLO_PEM_CRECE = 90
    export const FLOTANTE_COMBO_X = 50, FLOTANTE_COMBO_Y = 22,
        FLOTANTE_PERFECTO_X = 62, FLOTANTE_PERFECTO_Y = 50
    export const FLOTANTE_X_MIN = 4, FLOTANTE_Y_MIN = 12, FLOTANTE_X_MAX = 156 // el flotante se queda dentro del campo
    // El flotante del grado empieza en y 22 y, tras subir 10 px, acaba en y 12: nunca entra en la franja de arriba (y 0
    // a 9). Split: el flotante de los puntos sale FLOTANTE_SPLIT_DY px por encima del paquete (sus hijos aparecen a su
    // lado, a la misma altura).
    export const FLOTANTE_SPLIT_DY = 12

    // ---- Oleadas y tablas ----
    export const V_TOPE_4BIT = 34, V_TOPE_8BIT = 21,
        CANTIDAD_TOPE = 24, INTERVALO_MIN = 1000, MIN_DISTANCIA_PX = 20
    // sin fin, oleada w: cantidad = min(12 + w / 4, 24), v = min(14 + w / 3, 21); las divisiones se
    // quedan sin decimales
    export const SIN_FIN_CANTIDAD_BASE = 12, SIN_FIN_V_BASE = 14
    // los divisores de las dos fórmulas de arriba
    export const SIN_FIN_CANTIDAD_DIV = 4, SIN_FIN_V_DIV = 3
    // intervalo = max(2000 - 14 w, 1000) ms
    export const SIN_FIN_INTERVALO_BASE = 2000, SIN_FIN_INTERVALO_MENOS = 14
    // el reparto de tipos cambia poco a poco de la oleada 20 a la 40
    export const SIN_FIN_MEZCLA_DESDE = 20, SIN_FIN_MEZCLA_HASTA = 40
    export const SIN_FIN_BLOQUES0 = 4                                               // k = min(4 + j, 6) bloques
    // velocidad x 100: 2,5 + 0,25 j px/s
    export const SIN_FIN_VEL100_BASE = 250, SIN_FIN_VEL100_POR = 25
    // j >= 3: 4,0 px/s
    export const SIN_FIN_VEL100_RAPIDA = 400, SIN_FIN_RAPIDA_J = 3
    // para que el texto quepa en el paquete
    export const XOR_MAX = 9, DOBLE_MAX = 9, POTENCIADOR_MIN = 1, POTENCIADOR_MAX = 15
    // como mucho un 10 % de ceros entre los paquetes normales (solo para leer la regla; el juego no lo usa)
    export const CEROS_MAX_PCT = 10
    // un firewall tarda al menos 17,5 s en bajar (70 px / velocidad); para el programa de prueba de los autores, el
    // juego no lo lee
    export const FIREWALL_MIN_MS = 17500
    // Parejas: cada PAREJA_CADA apariciones llega un segundo paquete normal (N4 o N8 según el modo) a la misma altura,
    // al menos PAREJA_DISTANCIA carriles más allá. Cuenta como una entrada de la oleada (está en cantidad); si no queda
    // sitio libre, se pierde. Solo en el modo Sectores: número de oleada (s - 1) * 6 + w de PAREJA_DESDE_OLEADA a
    // PAREJA_HASTA_OLEADA (de la 1.4 a la 3.6, los sectores de 4 bits). En el modo sin fin desde la oleada
    // PAREJA_DESDE_SIN_FIN (9999 = nunca). Los sectores 4 y 5 y el modo sin fin no tienen parejas: con ellas
    // eran demasiado difíciles.
    export const PAREJA_CADA = 3, PAREJA_DESDE_OLEADA = 4, PAREJA_HASTA_OLEADA = 18
    export const PAREJA_DESDE_SIN_FIN = 9999, PAREJA_DISTANCIA = 2
    // primera oleada de 8 bits (la 4.1): sus primeros N8_REDONDOS paquetes N8 son múltiplos de 16
    export const N8_REDONDOS = 2

    // ---- Jugador imaginario del programa de prueba de los autores (el juego no lee estos valores) ----
    export const BOT_REACCION_MS = 390, BOT_APRENDIZ_MS = 260
    export const BOT_PRACTICA_MS = 160, BOT_EXPERTO_MS = 100, BOT_RAYO_MS = 150
    export const MARGEN_25FPS_MS = 500 // margen para 25 imágenes por segundo
    export const AVISO_MIN_MS = 900    // tiempo mínimo de aviso antes del impacto (solo como dato; nadie lo lee)

    // ---- Franja de arriba (panel) ----
    export const PANEL_TEXTO_Y = 1, PANEL_SECTOR_X = 2, PANEL_MARCAS_X = 16
    export const PANEL_MARCAS_DX = 5, PANEL_MARCAS_Y = 3, PANEL_MARCA = 3
    export const PANEL_MARCA_PARPADEO_MS = 500
    export const PANEL_LLAMA_X = 16, PANEL_LLAMA_Y = 1, PANEL_BARRA_X = 25
    export const PANEL_BARRA_Y = 3, PANEL_BARRA_ANCHO = 18, PANEL_BARRA_ALTO = 3
    export const PANEL_LLAMA_X_SIN_FIN = 28, PANEL_BARRA_SIN_FIN = [37, 3, 12, 3]
    export const PANEL_COMBO_X = 50, PANEL_VENTANA_X = 64,
        PANEL_VENTANA_Y = 3, PANEL_VENTANA_ANCHO = 24, PANEL_VENTANA_ALTO = 2
    // desde x5: el número del combo (font5) en y 1 y la barra de la ventana en y 7-8
    export const PANEL_VENTANA_Y_X5 = 7
    export const PANEL_SUMA_X = 92, PANEL_PUNTOS_DERECHA = 157
    // tutorial: suma y combo a la derecha de las celdas
    export const TUT_SUMA_X = 118, TUT_SUMA_Y = 89, TUT_COMBO_Y = 100

    // ---- Tarjetas ----
    export const TARJETA_X0 = 12, TARJETA_Y0 = 24, TARJETA_X1 = 148, TARJETA_Y1 = 100
    export const TARJETA_TITULO_Y = 32, TARJETA_PUNTOS_Y = 48, TARJETA_ANILLOS_Y = 62, TARJETA_PROXIMO_Y = 78
    export const TARJETA_LINEA_Y = 52, TARJETA_FIN_PUNTOS_Y = 66, TARJETA_ANILLO_R = 3
    // tarjeta tras el firewall 3: marca de visto + MENU_ENDLESS («Sin fin»)
    export const TARJETA_SIN_FIN_Y = 89, TARJETA_ICONO = 7, TARJETA_HUECO = 3
    // El Calliope Hacker (32 x 20, Graficos.dibujarHackerTarjeta): en la tarjeta del sector, a la izquierda de los
    // anillos, entre la línea de los puntos (y 48 a 55) y la línea «Próximo:» (y 78); en la tarjeta final, a la
    // izquierda de los anillos que laten, debajo de la línea de los puntos (y 66 a 73). Al perder el núcleo: desde
    // PERDIDO_FIGURA_MS (tras el congelado de 300 ms y el temblor de 400 ms) un recuadro tapa el campo (y 10 a 91) y la
    // figura está debajo del cartel «¡NÚCLEO PERDIDO!» (y 44 a 60), con el monitor en rojo. HACKER_CURSOR_MS: el cursor
    // del monitor cambia una vez por segundo, no más rápido, para cuidar la vista.
    export const TARJETA_FIGURA_X = 16, TARJETA_FIGURA_Y = 57, TARJETA_FIN_FIGURA_Y = 77, HACKER_CURSOR_MS = 1000
    export const PERDIDO_FIGURA_MS = 400, PERDIDO_FIGURA_X = 64, PERDIDO_FIGURA_Y = 66

    // ---- Modos, valores de inicio y semillas ----
    export const OLEADAS_POR_SECTOR = 6, SECTORES_TOTAL = 5, SIN_FIN_FIREWALL_CADA = 5
    export const VALOR_SIN_FIN = 100, EXTRA_SIN_FIN_BASE = 100, EXTRA_SECTORES_HECHOS = 6
    export const SEMILLA_OLEADA_BASE = 0x1B57, SEMILLA_OLEADA_SECTOR = 101
    export const SEMILLA_OLEADA_OLEADA = 7, SEMILLA_FIREWALL_BASE = 0x2F00, SEMILLA_FIREWALL_SECTOR = 31
    export const SEMILLA_SIN_FIN_MEZCLA = 0x9E37, TUT_SEMILLA = 1, TITULO_SEMILLA = 42

    // ---- Título y página de sectores (SEL_ = elección de sector) ----
    export const LLUVIA_COLUMNAS = 12, LLUVIA_X0 = 6
    export const LLUVIA_DX = 13, LLUVIA_COLA = 5, LLUVIA_VEL = 30
    export const LLUVIA_LETRA_MS = 300
    export const TITULO_X0 = 24, TITULO_Y0 = 6, TITULO_X1 = 136, TITULO_Y1 = 42
    export const TITULO_ROTULO_Y = 8, TITULO_BANDA_Y0 = 52, TITULO_BANDA_Y1 = 104
    export const TITULO_LINEA_DERECHA = 152, TITULO_LINEA_Y = 108, TITULO_FRANJA_Y0 = 105, TITULO_FRANJA_Y1 = 116
    export const RECORD_Y0 = 42      // tinta desde y 42 mientras se ve el menú: línea de récord en y 45
    export const SEL_TITULO_Y = 6, SEL_FILA_Y0 = 20, SEL_FILA_DY = 15
    export const SEL_ICONO_X = 10, SEL_CODIGO_X = 22, SEL_NOMBRE_X = 42
    export const SEL_DERECHA_X = 150, SEL_BLOQUEADO_Y = 99,
        SEL_BOTONES_Y = 108, SEL_MARCO_X0 = 6, SEL_MARCO_X1 = 154
    export const SEL_ESPERA_MS = 400, SEL_REPETIR_MS = 150
    export const SEL_OLEADA_FW = 7    // mejor oleada de un sector: 7 = llegó al firewall
    export const SIN_FIN_DESDE_SECTOR = 4 // sin fin desde «sector 4 alcanzado» (ya conoce los 8 bits)
    // página del modo sin fin cerrado (la segunda página)
    export const SIN_FIN_TITULO_Y = 52, SIN_FIN_ICONO_Y = 64, SIN_FIN_BLOQUEADO_Y = 76, SIN_FIN_VOLVER_Y = 92

    // ---- Tutorial ----
    export const TUT_BOTON_X = 149, TUT_BOTON_Y = 97, TUT_PARADA_Y = 50, TUT_PARPADEO_MS = 15000
    export const TUT_V_PARADA = 5, TUT_OLEADA_V = 10, TUT_OLEADA_PAUSA_MS = 2500, TUT_FLECHA_MS = 300
    // Los paquetes parados empiezan en y 16 (sus 5 px de abajo ya asoman bajo la franja de texto, y 0 a 22) y cuentan
    // como visibles desde y 21 (ya se ve la cifra): a 5 px/s son objetivo 1,0 s después de cargar el paso.
    export const TUT_INICIO_Y = 16, TUT_VISIBLE_Y = 21
    export const TUT_PASOS = 6

    // ---- Intro (las tablas están en cine.ts como hex) ----
    export const INTRO_ESCENAS_MS = 58000                       // 8000 + 10000 + 10000 + 12000 + 11000 + 7000
    export const INTRO_LINEA_NUCLEO_Y = 84, INTRO_IMPACTO_Y4 = 72
    export const INTRO_AVISO_Y4 = 50, INTRO_IMPACTO_Y5 = 46, INTRO_AVISO_Y5 = 24
    export const INTRO_CONSOLA_Y = 60

    // ---- Bits de las pistas en la memoria (BP_ = bit de pista) ----
    export const BP_HEX = 0, BP_ESPEJO = 1, BP_DOBLE = 2,
        BP_XOR = 3, BP_8BIT = 4, BP_SPLIT = 5, BP_PEM = 6
    export const BP_CAMARA_LENTA = 7, BP_AUTOBIT = 8, BP_FIREWALL = 9, BP_CIERRE = 10, BP_IMPACTO = 11

    export const SIN_BOTONES: Botones.EstadoBotones = { mantenidos: 0, pulsados: 0, soltados: 0 }
}

// Tipos de paquete. Los programas de prueba de los autores escriben los tipos con las letras N H M D X S E O A B, las
// iniciales de los nombres en inglés (M = mirror, espejo; E = EMP, PEM; O = overclock, cámara lenta; B = boss, el
// firewall), y Oleadas.tipoDeLetra(ch) las convierte; el juego mismo no las usa. Las mismas letras salen en PUNTOS_N …
// PUNTOS_S y en el reparto de las oleadas.
enum Paquete {
    Ninguno = 0, Normal = 1, Hex = 2, Espejo = 3, Doble = 4, Xor = 5,
    Split = 6, Pem = 7, CamaraLenta = 8, Autobit = 9, Bloque = 10, Sonda = 11
}
// Modos de Juego.iniciar (FondoTitulo = fondo del título).
enum ModoJuego { Sectores = 0, SinFin = 1, Tutorial = 2, FondoTitulo = 3 }
// Fases de una partida.
enum Fase {
    CuentaAtras = 0, Oleada = 1, OleadaHecha = 2, FirewallEntra = 3, Firewall = 4,
    FirewallRoto = 5, SectorSeguro = 6, Final = 7, NucleoPerdido = 8, Fin = 9
}
