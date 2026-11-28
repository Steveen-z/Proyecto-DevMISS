import { cx } from '@/presentation/utils/format';

interface Props {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/** Paginación con puntos suspensivos como en el diseño (1 2 …). */
export function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;

  const pages: (number | '…')[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }

  return (
    <nav className="pagination" aria-label="Paginación">
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="pagination__dot">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            className={cx('pagination__dot', p === page && 'is-active')}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        ),
      )}
    </nav>
  );
}
