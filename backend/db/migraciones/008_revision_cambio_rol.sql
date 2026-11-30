-- ============================================================
-- Migracion 008 - Revision de solicitudes de cambio de rol por el ADMIN
-- La solicitud queda PENDIENTE con los datos del futuro vendedor (DUI,
-- WhatsApp, telefono) hasta que un administrador la aprueba o rechaza.
-- ============================================================

BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM schema_migraciones WHERE version = '008') THEN
    RAISE EXCEPTION 'La migracion 008 (revision_cambio_rol) ya esta aplicada';
  END IF;
END $$;

ALTER TABLE solicitudes_cambio_rol
    ADD COLUMN dui             VARCHAR(10),
    ADD COLUMN numero_whatsapp VARCHAR(25),
    -- Telefono enviado en la solicitud para completar el perfil (NULL = se conserva el del perfil).
    ADD COLUMN telefono        VARCHAR(25),
    ADD COLUMN id_revisor      BIGINT REFERENCES usuarios(id_usuario) ON DELETE SET NULL;

-- Un usuario solo puede tener una solicitud en revision a la vez.
CREATE UNIQUE INDEX uq_solicitudes_pendiente_usuario
    ON solicitudes_cambio_rol(id_usuario) WHERE estado = 'PENDIENTE';

-- Cola del administrador por estado.
CREATE INDEX idx_solicitudes_estado_fecha
    ON solicitudes_cambio_rol(estado, fecha_solicitud DESC);

-- Auditoria de la decision del administrador.
ALTER TABLE auditoria DROP CONSTRAINT auditoria_accion_check;
ALTER TABLE auditoria ADD CONSTRAINT auditoria_accion_check
    CHECK (accion IN ('USUARIO_BLOQUEADO', 'USUARIO_ACTIVADO',
                      'PUBLICACION_RECHAZADA', 'PUBLICACION_RESTAURADA',
                      'DOCUMENTO_APROBADO', 'DOCUMENTO_RECHAZADO',
                      'SOLICITUD_APROBADA', 'SOLICITUD_RECHAZADA'));

ALTER TABLE auditoria DROP CONSTRAINT auditoria_entidad_check;
ALTER TABLE auditoria ADD CONSTRAINT auditoria_entidad_check
    CHECK (entidad IN ('USUARIO', 'PUBLICACION', 'DOCUMENTO', 'SOLICITUD'));

INSERT INTO schema_migraciones (version, nombre) VALUES ('008', 'revision_cambio_rol');

COMMIT;
