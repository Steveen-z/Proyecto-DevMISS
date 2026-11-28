'use client';

import { useState } from 'react';
import { cx } from '@/presentation/utils/format';
import { IconImage } from './Icons';

interface Props {
  src?: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

/** Imagen que, si no carga (ej. foto aún no descargada), muestra un fondo neutro en su lugar. */
export function SafeImage({ src, alt, className, loading = 'lazy' }: Props) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={cx('img-fallback', className)} role="img" aria-label={alt}>
        <IconImage size={28} />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} loading={loading} onError={() => setFailed(true)} />;
}
