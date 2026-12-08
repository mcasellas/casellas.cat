import React, { useCallback, useRef, useState } from 'react';

const MAX_ZOOM = 4;
const TAP_ZOOM = 2.5;
const SWIPE_THRESHOLD = 50;
const TAP_SLOP = 8;
const DOUBLE_TAP_MS = 300;

interface View {
  zoom: number;
  x: number;
  y: number;
}

interface Point {
  x: number;
  y: number;
}

const INITIAL_VIEW: View = { zoom: 1, x: 0, y: 0 };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * Zoom del visor de fotos: pessic, roda, doble clic / doble toc i arrossegament.
 * Sense zoom, arrossegar horitzontalment passa de foto.
 * Amb `rotated` (visor girat 90°), els gestos segueixen els eixos de la foto.
 */
export function useImageZoom({ rotated, onSwipe, onBackdropClick }: {
  rotated: boolean;
  onSwipe: (step: 1 | -1) => void;
  onBackdropClick: () => void;
}) {
  const [view, setView] = useState<View>(INITIAL_VIEW);
  const [isGesturing, setIsGesturing] = useState(false);
  // Els gestos disparen molts esdeveniments abans del següent render: es llegeix de la ref.
  const viewRef = useRef<View>(INITIAL_VIEW);
  const viewportElement = useRef<HTMLDivElement | null>(null);
  const imageElement = useRef<HTMLImageElement | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef({ start: { x: 0, y: 0 }, view: INITIAL_VIEW, distance: 0, moved: false, pinched: false, onBackdrop: false });
  const lastTap = useRef<(Point & { time: number }) | null>(null);
  const rotatedRef = useRef(rotated);
  rotatedRef.current = rotated;

  const apply = useCallback((next: View) => {
    const container = viewportElement.current;
    const img = imageElement.current;
    const zoom = Math.min(MAX_ZOOM, Math.max(1, next.zoom));
    let { x, y } = next;
    if (zoom > 1 && container && img) {
      const maxX = Math.max(0, (img.offsetWidth * zoom - container.clientWidth) / 2);
      const maxY = Math.max(0, (img.offsetHeight * zoom - container.clientHeight) / 2);
      x = Math.min(maxX, Math.max(-maxX, x));
      y = Math.min(maxY, Math.max(-maxY, y));
    }
    viewRef.current = zoom > 1 ? { zoom, x, y } : INITIAL_VIEW;
    setView(viewRef.current);
  }, []);

  // De coordenades de pantalla a coordenades del visor, amb l'origen al centre,
  // que és on se centra la imatge. Tots els càlculs es fan en aquest sistema.
  const toLocal = useCallback((e: { clientX: number; clientY: number }): Point => {
    const rect = viewportElement.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    return rotatedRef.current ? { x: y, y: -x } : { x, y };
  }, []);

  /** Vista amb el zoom demanat on el punt `from` de la foto queda a `to`. */
  const zoomedView = useCallback((base: View, nextZoom: number, from: Point, to: Point = from): View => {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, nextZoom));
    const ratio = zoom / base.zoom;
    return { zoom, x: to.x - (from.x - base.x) * ratio, y: to.y - (from.y - base.y) * ratio };
  }, []);

  const resetZoom = useCallback(() => {
    pointers.current.clear();
    lastTap.current = null;
    viewRef.current = INITIAL_VIEW;
    setView(INITIAL_VIEW);
    setIsGesturing(false);
  }, []);

  const toggleZoom = () => apply(viewRef.current.zoom > 1 ? INITIAL_VIEW : { zoom: TAP_ZOOM, x: 0, y: 0 });

  /** Desplaça la vista (teclat). Retorna false si no hi ha zoom. */
  const panBy = (dx: number, dy: number) => {
    const { zoom, x, y } = viewRef.current;
    if (zoom <= 1) return false;
    apply({ zoom, x: x - dx, y: y - dy });
    return true;
  };

  // Listener natiu: el onWheel de React és passiu i no permet preventDefault.
  const viewportRef = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    viewportElement.current = element;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      // El pessic del trackpad arriba com a roda amb ctrlKey i deltes petits.
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      apply(zoomedView(viewRef.current, viewRef.current.zoom * factor, toLocal(e)));
    };
    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, [apply, toLocal, zoomedView]);

  // La foto que surt es desmunta tard i no ha d'esborrar la referència de la nova.
  const imageRef = (element: HTMLImageElement | null) => {
    if (element) imageElement.current = element;
  };

  const isOnImage = ({ clientX, clientY }: React.PointerEvent) => {
    const rect = imageElement.current?.getBoundingClientRect();
    return !!rect && clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
  };

  // Es crida quan canvia el nombre de dits: el gest continua des de la posició actual.
  const rebase = () => {
    const [a, b] = Array.from(pointers.current.values()) as Point[];
    if (!a) return;
    gesture.current.start = b ? midpoint(a, b) : a;
    gesture.current.distance = b ? distance(a, b) : 0;
    gesture.current.view = viewRef.current;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = toLocal(e);
    if (pointers.current.size === 0) {
      gesture.current.moved = false;
      gesture.current.pinched = false;
      gesture.current.onBackdrop = viewRef.current.zoom === 1 && !isOnImage(e);
    }
    pointers.current.set(e.pointerId, point);
    if (pointers.current.size > 1) {
      gesture.current.pinched = true;
      gesture.current.moved = true;
    }
    rebase();
    setIsGesturing(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, toLocal(e));
    const [a, b] = Array.from(pointers.current.values()) as Point[];
    const { start, view: base } = gesture.current;

    if (b) {
      if (gesture.current.distance === 0) return;
      apply(zoomedView(base, base.zoom * (distance(a, b) / gesture.current.distance), start, midpoint(a, b)));
      return;
    }

    const dx = a.x - start.x;
    const dy = a.y - start.y;
    if (Math.hypot(dx, dy) > TAP_SLOP) gesture.current.moved = true;
    if (!gesture.current.moved) return;

    if (base.zoom > 1) {
      apply({ zoom: base.zoom, x: base.x + dx, y: base.y + dy });
    } else if (!gesture.current.pinched) {
      viewRef.current = { zoom: 1, x: dx * 0.5, y: 0 };
      setView(viewRef.current);
    }
  };

  const onPointerEnd = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size > 0) {
      rebase();
      return;
    }
    setIsGesturing(false);

    const point = toLocal(e);
    const { moved, pinched, onBackdrop, start } = gesture.current;
    const cancelled = e.type === 'pointercancel';

    if (moved || cancelled) {
      lastTap.current = null;
      if (viewRef.current.zoom > 1) return;
      apply(INITIAL_VIEW);
      const dx = point.x - start.x;
      if (!pinched && !cancelled && Math.abs(dx) > SWIPE_THRESHOLD) onSwipe(dx < 0 ? 1 : -1);
      return;
    }

    if (onBackdrop) return;
    const previous = lastTap.current;
    if (previous && e.timeStamp - previous.time < DOUBLE_TAP_MS && distance(previous, point) < 30) {
      lastTap.current = null;
      apply(viewRef.current.zoom > 1 ? INITIAL_VIEW : zoomedView(viewRef.current, TAP_ZOOM, point));
    } else {
      lastTap.current = { ...point, time: e.timeStamp };
    }
  };

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (gesture.current.onBackdrop && !gesture.current.moved) onBackdropClick();
  };

  const imageStyle: React.CSSProperties = {
    transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.zoom})`,
    transition: isGesturing ? 'none' : 'transform 0.25s ease-out',
    cursor: view.zoom > 1 ? (isGesturing ? 'grabbing' : 'grab') : 'zoom-in',
  };

  return {
    zoom: view.zoom,
    viewportRef,
    imageRef,
    imageStyle,
    gestureHandlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onClick },
    toggleZoom,
    panBy,
    resetZoom,
  };
}
