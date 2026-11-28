'use client';

import { useState } from 'react';
import { IconEye, IconEyeOff, IconLock } from './Icons';

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  invalid?: boolean;
  id?: string;
}

/** Campo de contraseña con botón para mostrarla u ocultarla. */
export function PasswordInput({ value, onChange, placeholder, autoComplete, invalid, id }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="input-icon">
      <IconLock size={17} className="input-icon__lead" />
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={invalid}
      />
      <button
        type="button"
        className="input-icon__action"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
      >
        {visible ? <IconEyeOff size={17} /> : <IconEye size={17} />}
      </button>
    </div>
  );
}
