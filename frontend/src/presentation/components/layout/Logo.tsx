import { cx } from '@/presentation/utils/format';

/** Logotipo oficial MB InmobiSV (blanco, para fondos morados o fotos). */
export function Logo({ size = 'sm', className }: { size?: 'sm' | 'lg'; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/logo-mb.png"
      alt="MB InmobiSV"
      className={cx('logo-img', size === 'lg' && 'logo-img--lg', className)}
    />
  );
}
