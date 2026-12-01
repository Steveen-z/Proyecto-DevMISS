'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cx } from '@/presentation/utils/format';
import { SafeImage } from '../ui/SafeImage';

interface Props {
  images: string[];
  title: string;
}

/** Distancia mínima (px) de un deslizamiento para cambiar de foto. */
const SWIPE_PX = 40;

/**
 * Carrusel de fotos del detalle: flechas, deslizar con el dedo o el mouse, teclado
 * (← →) y miniaturas. Cada foto se ve completa (sin recortes) sobre un fondo difuminado.
 * Solo se descargan la foto visible y sus vecinas.
 */
export function PhotoCarousel({ images, title }: Props) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const start = useRef<number | null>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const total = images.length;

  const go = useCallback((i: number) => setIndex(((i % total) + total) % total), [total]);

  // Si cambian las fotos (p. ej. llega el detalle completo), no quedar fuera de rango.
  useEffect(() => {
    if (index >= total) setIndex(0);
  }, [index, total]);

  // Mantener visible la miniatura activa.
  useEffect(() => {
    const el = thumbs.current?.children[index] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [index]);

  if (total === 0) {
    return (
      <div className="carousel carousel--empty">
        <SafeImage src={undefined} alt={title} className="carousel__img" />
      </div>
    );
  }

  const onPointerDown = (e: React.PointerEvent) => {
    // Las flechas están dentro del visor: si se capturara el puntero aquí, su clic nunca llegaría al botón.
    if (total < 2 || (e.target as HTMLElement).closest('button')) return;
    start.current = e.clientX;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (start.current === null) return;
    const dx = e.clientX - start.current;
    // Se captura el puntero solo cuando de verdad se arrastra (así se puede soltar fuera del visor).
    if (Math.abs(dx) > 5 && !(e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    setDrag(dx);
  };
  const onPointerEnd = () => {
    if (start.current === null) return;
    if (drag <= -SWIPE_PX) go(index + 1);
    else if (drag >= SWIPE_PX) go(index - 1);
    start.current = null;
    setDrag(0);
  };

  return (
    <div
      className="carousel"
      role="region"
      aria-roledescription="carrusel"
      aria-label={`Fotos de ${title}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      <div
        className="carousel__viewport"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div
          className={cx('carousel__track', drag !== 0 && 'is-dragging')}
          style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}
        >
          {images.map((src, i) => {
            const near = Math.abs(i - index) <= 1 || (index === 0 && i === total - 1) || (index === total - 1 && i === 0);
            return (
              <div
                key={src + i}
                className="carousel__slide"
                role="group"
                aria-roledescription="foto"
                aria-label={`${i + 1} de ${total}`}
                aria-hidden={i !== index}
              >
                {near && (
                  <>
                    <SafeImage className="carousel__backdrop" src={src} alt="" loading="eager" />
                    <SafeImage className="carousel__img" src={src} alt={i === 0 ? title : `${title}, foto ${i + 1}`} priority={i === index} loading="eager" />
                  </>
                )}
              </div>
            );
          })}
        </div>

        {total > 1 && (
          <>
            <button type="button" className="carousel__nav carousel__nav--prev" aria-label="Foto anterior" onClick={() => go(index - 1)}>
              ‹
            </button>
            <button type="button" className="carousel__nav carousel__nav--next" aria-label="Foto siguiente" onClick={() => go(index + 1)}>
              ›
            </button>
            <span className="carousel__count" aria-live="polite">
              {index + 1} / {total}
            </span>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="carousel__thumbs" ref={thumbs}>
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              className={cx('carousel__thumb', i === index && 'is-active')}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === index}
              onClick={() => go(i)}
            >
              <SafeImage src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
