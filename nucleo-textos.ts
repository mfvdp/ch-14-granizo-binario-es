// Plantilla: catálogo de textos. Cada versión del juego tiene un solo idioma.
// Dos catálogos y una forma de leerlos: el catálogo base de abajo (textos de las pantallas de la plantilla) y el
// catálogo del juego, que se entrega una vez con Textos.ponerCatalogoJuego(...) (Flujo.iniciar lo hace con
// descripcion.catalogo). Textos.texto(clave) busca primero en el catálogo base y luego en el del juego; cada clave
// puede estar solo una vez en los dos. Si falta una clave, devuelve la propia clave.
// Cada fila es un texto en el idioma de esta versión.
// El comentario del final «// max N» dice cuántas letras puede tener el texto como mucho; un programa de prueba
// lo lee y revisa cada entrada (largo, letras de font8, marcadores).
// Solo letras que tiene font8: ASCII y Latin-1. Nada de comillas tipográficas, rayas ni puntos suspensivos.
// font5 no tiene tildes: muestra los textos del catálogo con font8, o con font5 solo a través de
// Pantalla.imprimirAuto. Este módulo no dibuja nada.

namespace Textos {
    // Nombre del estudio en la tarjeta del estudio (fijo, no se traduce; «presenta» es la clave PRESENTS del catálogo).
    export const NOMBRE_ESTUDIO_1 = "CALLIOPE"
    export const NOMBRE_ESTUDIO_2 = "HACKER"

    let catalogoJuego: { [clave: string]: string } = null

    // Catálogo base de las pantallas de la plantilla.
    const catalogoBase: { [clave: string]: string } = {
        "PRESENTS": "PRESENTA", // max 11
        "SKIP": "A/B: OMITIR", // max 18
        "MENU_START": "Jugar", // max 11
        "MENU_TUTORIAL": "Tutorial", // max 11
        "MENU_SCORES": "Récords", // max 11
        "MENU_INTRO": "Intro", // max 11
        "BEST": "RÉCORD", // max 7
        "TUT_Q": "¿Hacer el tutorial?", // max 20
        "TUT_YES": "A: Sí, enséñame", // max 20
        "TUT_NO": "B: Omitir", // max 22
        "TUT_DONE": "¡Listo!", // max 12
        "TUT_DONE_H": "A: ¡Vamos!   B: Menú", // max 24
        "TUT_RETRY": "¡Otra vez!", // max 12
        "TUT_EARLY": "¡Aún no!", // max 12
        "TUT_GOOD": "¡Genial!", // max 12
        "TUT_ABORT": "Mantén ABAJO: salir", // max 24
        "TUT_ABORT_B": "Mantén B: salir", // max 24
        "NEW_BEST": "¡NUEVO RÉCORD!", // max 16
        "GO_TITLE": "¡FIN!", // max 10
        "GO_SCORE": "Puntos", // max 9
        "GO_BEST": "Récord", // max 9
        "GO_RANK": "Puesto", // max 9
        "GO_KEYS": "A: Otra vez   B: Menú", // max 24
        "INI_TITLE": "Tus iniciales:", // max 16
        "INI_KEYS": "ARRIBA/ABAJO  A: OK", // max 20
        "SC_TITLE": "Récords", // max 12
        "SC_EMPTY": "Mínimo {0} puntos.", // max 20
        "BACK": "B: Volver", // max 12
        "PA_TITLE": "Pausa", // max 8
        "PA_RESUME": "Continuar", // max 12
        "PA_RESTART": "Reiniciar", // max 12
        "PA_TUT_QUIT": "Salir del tutorial", // max 18
        "PA_VOLUME": "Volumen", // max 12
        "PA_QUIT": "Menú principal", // max 14
        "PA_KEYS": "A: OK   B: Volver", // max 20
    }

    // Pone el catálogo del juego. Flujo.iniciar lo llama una vez, antes de que se muestre el primer texto.
    export function ponerCatalogoJuego(c: { [clave: string]: string }): void {
        catalogoJuego = c
    }

    // Texto de una clave del catálogo; si falta la clave, devuelve la propia clave.
    export function texto(clave: string): string {
        let s = catalogoBase[clave]
        if (!s && catalogoJuego) s = catalogoJuego[clave]
        return s ? s : clave
    }

    // true si la clave está en uno de los dos catálogos.
    export function tieneTexto(clave: string): boolean {
        return !!catalogoBase[clave] || (!!catalogoJuego && !!catalogoJuego[clave])
    }

    // Cambia {0} y {1} en el texto de la clave (por números o textos).
    export function rellenar(clave: string, a: number | string, b?: number | string): string {
        let s = texto(clave)
        s = reemplazarUnaVez(s, "{0}", "" + a)
        if (b !== undefined) s = reemplazarUnaVez(s, "{1}", "" + b)
        return s
    }

    function reemplazarUnaVez(s: string, marcador: string, valor: string): string {
        const i = s.indexOf(marcador)
        if (i < 0) return s
        return s.substr(0, i) + valor + s.substr(i + marcador.length)
    }
}
