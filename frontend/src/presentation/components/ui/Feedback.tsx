import Link from 'next/link';

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: { href: string; label: string } }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && (
        <Link href={action.href} className="btn btn--teal">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function StatCard({ value, label, href }: { value: number | string; label: string; href?: string }) {
  const body = (
    <>
      <span className="stat__value">{value}</span>
      <span className="stat__label">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className="stat stat--link">
      {body}
    </Link>
  ) : (
    <div className="stat">{body}</div>
  );
}

export function Loading({ text = 'Cargando…' }: { text?: string }) {
  return <p className="muted loading-line">{text}</p>;
}
