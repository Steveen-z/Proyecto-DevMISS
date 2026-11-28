import { cx } from '@/presentation/utils/format';

type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'muted';

const TONE_BY_VALUE: Record<string, Tone> = {
  APROBADA: 'ok', APROBADO: 'ok', ACTIVO: 'ok', RESPONDIDA: 'ok', DISPONIBLE: 'ok',
  PENDIENTE: 'warn', RESERVADA: 'warn',
  RECHAZADA: 'bad', RECHAZADO: 'bad', SUSPENDIDO: 'bad', VENDIDA: 'muted',
  CLIENTE: 'info', VENDEDOR: 'info', ADMIN: 'info',
};

/** Etiqueta de estado con color según su valor. */
export function StatusBadge({ value, label, tone }: { value: string; label?: string; tone?: Tone }) {
  const t = tone ?? TONE_BY_VALUE[value] ?? 'muted';
  return <span className={cx('status', `status--${t}`)}>{label ?? value}</span>;
}
