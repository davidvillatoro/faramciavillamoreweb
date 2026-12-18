import { prefersReducedMotion } from 'svelte/motion';
import type { TransitionConfig } from 'svelte/transition';

type OpcionesTransicion = {
  duracion?: number;
};

const CURVA_SALIDA = 'cubic-bezier(0.23, 1, 0.32, 1)';

/**
 * Entrada y salida de modales: opacidad, desplazamiento corto y escala desde 0.97.
 * Respeta prefers-reduced-motion porque las transiciones de Svelte no usan CSS global.
 */
export function transicionModal(
  _nodo: Element,
  opciones: OpcionesTransicion = {},
  { direction }: { direction: 'in' | 'out' | 'both' },
): TransitionConfig {
  const esSalida = direction === 'out';
  const duracion = prefersReducedMotion.current
    ? 0
    : (opciones.duracion ?? (esSalida ? 120 : 170));

  return {
    duration: duracion,
    easing: (t) => 1 - Math.pow(1 - t, 3),
    css: (t) =>
      `opacity: ${t}; transform: translateY(${(1 - t) * (esSalida ? 4 : 6)}px) scale(${0.97 + 0.03 * t});`,
  };
}

/**
 * Entrada y salida de avisos (toasts) desde la parte inferior derecha.
 */
export function transicionToast(
  _nodo: Element,
  opciones: OpcionesTransicion = {},
  { direction }: { direction: 'in' | 'out' | 'both' },
): TransitionConfig {
  const esSalida = direction === 'out';
  const duracion = prefersReducedMotion.current
    ? 0
    : (opciones.duracion ?? (esSalida ? 140 : 220));

  return {
    duration: duracion,
    easing: (t) => 1 - Math.pow(1 - t, 3),
    css: (t) =>
      `opacity: ${t}; transform: translateY(${(1 - t) * 10}px) scale(${0.98 + 0.02 * t});`,
  };
}

/**
 * Transición de paneles laterales (menú móvil): solo desplazamiento y opacidad.
 */
export function transicionLateral(
  _nodo: Element,
  opciones: OpcionesTransicion = {},
  { direction }: { direction: 'in' | 'out' | 'both' },
): TransitionConfig {
  const esSalida = direction === 'out';
  const duracion = prefersReducedMotion.current
    ? 0
    : (opciones.duracion ?? (esSalida ? 160 : 220));

  return {
    duration: duracion,
    easing: (t) => 1 - Math.pow(1 - t, 3),
    css: (t) => `opacity: ${t}; transform: translateX(${(t - 1) * 100}%);`,
  };
}

export const curvaSalida = CURVA_SALIDA;
