-- ============================================================
-- Migracion 009 - Aprobacion de publicaciones por el administrador
-- Toda publicacion nueva queda PENDIENTE hasta que un ADMIN la aprueba
-- (PENDIENTE -> ACTIVA) o la rechaza con motivo. Se audita la aprobacion.
-- ============================================================

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM schema_migraciones WHERE version = '009') THEN
    RAISE EXCEPTION 'La migracion 009 (aprobacion_publicaciones) ya esta aplicada';
  END IF;
END $$;

ALTER TABLE auditoria DROP CONSTRAINT auditoria_accion_check;
ALTER TABLE auditoria ADD CONSTRAINT auditoria_accion_check
    CHECK (accion IN ('USUARIO_BLOQUEADO', 'USUARIO_ACTIVADO',
                      'PUBLICACION_APROBADA', 'PUBLICACION_RECHAZADA', 'PUBLICACION_RESTAURADA',
                      'DOCUMENTO_APROBADO', 'DOCUMENTO_RECHAZADO',
                      'SOLICITUD_APROBADA', 'SOLICITUD_RECHAZADA'));

-- Cola de revision del administrador.
CREATE INDEX idx_publicaciones_pendientes
    ON publicaciones(fecha_publicacion) WHERE estado = 'PENDIENTE';

INSERT INTO schema_migraciones (version, nombre) VALUES ('009', 'aprobacion_publicaciones');

COMMIT;
