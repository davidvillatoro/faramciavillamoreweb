type ParametrosModal = {
  alCerrar: () => void;
};

const SELECTOR_ENFOCABLES = [
  'a[href]',
  'button:not([disabled]):not([data-cerrar-modal])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function obtenerEnfocables(contenedor: HTMLElement): HTMLElement[] {
  return Array.from(contenedor.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLES)).filter(
    (elemento) =>
      elemento.offsetWidth > 0 || elemento.offsetHeight > 0 || elemento.getClientRects().length > 0,
  );
}

/**
 * Acción para diálogos modales: bloquea el scroll de fondo, enfoca el primer control,
 * encierra el tabulador dentro del diálogo, cierra con Escape y restaura el foco al salir.
 */
export function modalAccesible(nodo: HTMLElement, parametros: ParametrosModal) {
  let opciones = parametros;
  const elementoPrevio = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const overflowPrevio = document.body.style.overflow;
  const paddingPrevio = document.body.style.paddingRight;

  const anchoBarra = window.innerWidth - document.documentElement.clientWidth;
  document.body.style.overflow = 'hidden';
  if (anchoBarra > 0) {
    document.body.style.paddingRight = `${anchoBarra}px`;
  }

  const enfocarInicial = () => {
    const destino =
      nodo.querySelector<HTMLElement>('[data-autofocus]') ??
      obtenerEnfocables(nodo).find((elemento) => !elemento.hasAttribute('data-cerrar-modal')) ??
      nodo;
    destino.focus({ preventScroll: true });
  };

  const temporizador = window.setTimeout(enfocarInicial, 0);

  function alTeclear(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      evento.stopPropagation();
      opciones.alCerrar();
      return;
    }

    if (evento.key !== 'Tab') return;

    const enfocables = obtenerEnfocables(nodo);

    if (enfocables.length === 0) {
      evento.preventDefault();
      nodo.focus({ preventScroll: true });
      return;
    }

    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    const activo = document.activeElement;

    if (evento.shiftKey) {
      if (activo === primero || !nodo.contains(activo)) {
        evento.preventDefault();
        ultimo.focus();
      }
    } else if (activo === ultimo || !nodo.contains(activo)) {
      evento.preventDefault();
      primero.focus();
    }
  }

  nodo.addEventListener('keydown', alTeclear);

  return {
    update(nuevosParametros: ParametrosModal) {
      opciones = nuevosParametros;
    },
    destroy() {
      window.clearTimeout(temporizador);
      nodo.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflowPrevio;
      document.body.style.paddingRight = paddingPrevio;
      if (elementoPrevio?.isConnected) {
        elementoPrevio.focus({ preventScroll: true });
      }
    },
  };
}
