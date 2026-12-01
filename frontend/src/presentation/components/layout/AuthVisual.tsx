interface Props {
  title: string;
  subtitle: string;
  tagline?: string;
  text?: string;
}

/** Panel izquierdo de inicio de sesión y registro: degradado de marca sobre la foto de una casa. */
export function AuthVisual({ title, subtitle, tagline, text }: Props) {
  return (
    <div className="auth-split__visual">
      <div className="auth-split__overlay">
        <p className="auth-split__welcome">
          {title}
          <span>{subtitle}</span>
        </p>
        {tagline && <p className="auth-split__tagline">{tagline}</p>}
        {text && <p className="auth-split__text">{text}</p>}
        <p>puedes comprar terrenos</p>
      </div>
    </div>
  );
}
