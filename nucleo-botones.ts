// Plantilla: leer los botones. Cada pulsación real cuenta exactamente una vez.
// Uso: Botones.preparar() una vez al arrancar (registra los avisos de pulsación), Botones.leer() una vez en cada
// imagen (fotograma) -> EstadoBotones, Botones.olvidar() tira las pulsaciones que ya se conocen pero aún no se han
// entregado (el Flujo lo llama en cada cambio de estado).
// Un juego lee los botones SOLO a través del EstadoBotones que el Flujo pasa a sus funciones de actualizar;
// nunca llames a controller.X.isPressed() ni a onEvent() en un juego (eso saltaría el recuento y la pausa).
//
// Por qué es tan complicado: MakeCode marca primero el botón como pulsado (isPressed) y avisa de la pulsación
// más tarde, a su ritmo (0 o más imágenes después). Así una pulsación puede verse como flanco (el botón pasa de
// suelto a pulsado), como aviso o como las dos cosas, en imágenes distintas. Para cada botón i (bit 1 << i):
//   eventos = avisos de pulsación desde la última imagen,
//   deuda = pulsaciones ya contadas por su flanco cuyo aviso aún tiene que llegar (ese aviso se traga),
//   pendientes = pulsaciones que solo se conocen por su aviso y aún no se han entregado.
// Un flanco visible cuenta en la misma imagen; como mucho una pulsación por botón e imagen, las demás esperan a
// las siguientes imágenes. Así nada cuenta dos veces, y cuando han llegado todos los avisos, el número contado es
// igual al de pulsaciones. Una pulsación más corta que una imagen (sin flanco visible) cuenta en la imagen en que
// llega su aviso. Se supone que no se pierde ningún aviso (una sola escena, avisos sin esperas). Medido: 60
// toques = 60 pasos.
// Rebote de los botones: los botones del GameKit los lee MakeCode; un contacto que rebota daría dos avisos y dos
// pulsaciones. Aquí no se filtra: hay que comprobarlo en el aparato.
// soltados es solo un flanco (nunca doble); una pulsación sin flanco visible tampoco tiene un soltado visible.
//
// Ventana de calma: un flanco puede pagarse con el aviso de una pulsación ANTERIOR del mismo botón que no tuvo
// flanco visible (más corta que una imagen); el aviso propio del flanco llega entonces 0..2 imágenes después
// como nueva pulsación pendiente. Si esa pulsación cambió el estado, el aviso tardío sería una pulsación
// fantasma en el estado nuevo. Por eso olvidar() abre por botón una ventana de CALMA_IMAGENES imágenes: un aviso
// sobrante puede todavía pagar un flanco visible de la misma imagen, cualquier otro aviso sobrante se tira.
// Los flancos visibles siguen contando. El precio: se pierde una pulsación sin flanco visible cuyo aviso llega
// dentro de la ventana. Fuera de la ventana no cambia nada.
// Además:
//   - Si un aviso sobrante paga el flanco visible dentro de la ventana, el aviso propio del flanco aún tiene que
//     llegar; por eso la ventana de ese botón se carga otra vez (CALMA_IMAGENES - 1) y lo tira. Si no, la
//     pulsación nueva contaría dos veces.
//   - Tope de espera: como mucho PENDIENTES_MAX (2) pulsaciones conocidas esperan por botón tras una imagen,
//     las más viejas caducan; deuda <= DEUDA_MAX (3). Sin sobrecarga (como mucho una pulsación por botón e
//     imagen) no cambia nada; si alguien machaca un botón, se para como mucho 2 imágenes después de su último
//     aviso en vez de seguir durante segundos.
//   - Mantenido durante un cambio de estado: un botón que está pulsado cuando corre olvidar() no aparece como
//     mantenido (ni como soltado) hasta que se ha soltado una vez (bit en `bloqueados`). Al seguir con A, el
//     juego no acelera a tope hasta que se pulsa A otra vez.

namespace Botones {
    export const L = 1, R = 2, U = 4, D = 8, A = 16, B = 32, MENU = 64
    export const CANTIDAD = 7
    export interface EstadoBotones { mantenidos: number; pulsados: number; soltados: number }

    const eventos = [0, 0, 0, 0, 0, 0, 0], deuda = [0, 0, 0, 0, 0, 0, 0], pendientes = [0, 0, 0, 0, 0, 0, 0]
    const calma = [0, 0, 0, 0, 0, 0, 0]                      // imágenes que quedan de la calma tras olvidar()
    const CALMA_IMAGENES = 3                                 // el aviso llega como mucho 2 imágenes tras el flanco
    const PENDIENTES_MAX = 2, DEUDA_MAX = 3                  // topes de espera por botón (sobrecarga, ver arriba)
    let ultimosMantenidos = 0
    let bloqueados = 0                                       // mantenidos en el último olvidar(): ocultos hasta soltar
    let listo = false
    const botonesImagen: EstadoBotones = { mantenidos: 0, pulsados: 0, soltados: 0 } // un solo objeto para cada imagen

    // Bits de los botones mantenidos ahora (L1 R2 U4 D8 A16 B32 MENU64).
    export function botonesMantenidos(): number {
        let b = 0
        if (controller.left.isPressed()) b |= L
        if (controller.right.isPressed()) b |= R
        if (controller.up.isPressed()) b |= U
        if (controller.down.isPressed()) b |= D
        if (controller.A.isPressed()) b |= A
        if (controller.B.isPressed()) b |= B
        if (controller.menu.isPressed()) b |= MENU
        return b
    }

    // Registra los siete avisos de pulsación (así también se sustituye el menú del sistema en el botón de menú)
    // y toma qué botones están mantenidos al encender: un botón mantenido al encender no es una pulsación.
    // En el GameKit, un botón así llega como aviso en el primer instante; eso da como mucho una pulsación.
    export function preparar(): void {
        if (listo) return
        listo = true
        controller.left.onEvent(ControllerButtonEvent.Pressed, () => { eventos[0]++ })
        controller.right.onEvent(ControllerButtonEvent.Pressed, () => { eventos[1]++ })
        controller.up.onEvent(ControllerButtonEvent.Pressed, () => { eventos[2]++ })
        controller.down.onEvent(ControllerButtonEvent.Pressed, () => { eventos[3]++ })
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => { eventos[4]++ })
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => { eventos[5]++ })
        controller.menu.onEvent(ControllerButtonEvent.Pressed, () => { eventos[6]++ })
        ultimosMantenidos = botonesMantenidos() // después de registrar los avisos
    }

    // Una vez en cada imagen (desde el Flujo). Devuelve el objeto común EstadoBotones (no lo guardes: cambia).
    export function leer(): EstadoBotones {
        const mantenidos = botonesMantenidos()
        const flanco = mantenidos & ~ultimosMantenidos
        let pulsados = 0
        for (let i = 0; i < CANTIDAD; i++) {
            const e = eventos[i], ed = (flanco >> i) & 1
            let o = deuda[i], d = pendientes[i], q = calma[i]
            const pagado = Math.min(e, o)                      // avisos tardíos de pulsaciones ya contadas por flanco
            o -= pagado; d += e - pagado
            if (q > 0) {                                       // ventana de calma: un aviso sobrante solo puede pagar
                q--                                            // el flanco visible de esta imagen; el resto se tira
                d = Math.min(d, ed)
                if (d > 0) q = CALMA_IMAGENES - 1              // el aviso propio del flanco aún tiene que llegar
            }
            if (ed || d > 0) {
                pulsados |= 1 << i
                if (d > 0) d--                                 // este flanco (o pulsación) lo paga un aviso ya llegado
                else if (o < DEUDA_MAX) o++                    // primero el flanco: su aviso aún tiene que llegar
            }
            eventos[i] = 0; deuda[i] = o; calma[i] = q
            pendientes[i] = Math.min(d, PENDIENTES_MAX)        // tope de espera: las pulsaciones más viejas caducan
        }
        const soltados = ultimosMantenidos & ~mantenidos & ~bloqueados // solo flanco; antes de poner ultimosMantenidos
        bloqueados &= mantenidos                               // soltado una vez: vuelve a contar desde la próxima
        ultimosMantenidos = mantenidos
        botonesImagen.mantenidos = mantenidos & ~bloqueados; botonesImagen.pulsados = pulsados; botonesImagen.soltados = soltados
        if (Nucleo.REGISTRO_BOTONES && pulsados) console.log("PR " + pulsados + " ms=" + control.millis())
        return botonesImagen
    }

    // Al cambiar de estado: las pulsaciones conocidas (pendientes) que aún no se han entregado se tiran; así un botón
    // machacado no se cuela en la pantalla siguiente. La deuda se queda a propósito: los avisos tardíos de
    // pulsaciones ya contadas deben seguir tragándose; si no, contarían otra vez. La ventana de calma (ver arriba)
    // tira además los avisos tardíos de pulsaciones de antes del cambio que no cubre la deuda. Los botones mantenidos
    // ahora quedan ocultos en `mantenidos` (y en `soltados`) hasta que se sueltan una vez.
    export function olvidar(): void {
        for (let i = 0; i < CANTIDAD; i++) { pendientes[i] = 0; calma[i] = CALMA_IMAGENES }
        bloqueados = ultimosMantenidos
    }

    // Ayuda pequeña para el juego: ¿se pulsó el botón bit en esta imagen?
    export function estaPulsado(i: EstadoBotones, bit: number): boolean { return (i.pulsados & bit) != 0 }
}
