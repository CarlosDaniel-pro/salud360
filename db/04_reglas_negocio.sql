-- Reglas de negocio de la ERS aplicadas en la base de datos.
-- Ejecutar después de 01, 02 y 03, o directamente sobre una base existente.
-- Se puede repetir sin perder datos.
BEGIN;
SET LOCAL search_path = public;
SET LOCAL client_min_messages = warning;

-- ---------------------------------------------------------------------
-- RF_06 y RF_09: citas
-- ---------------------------------------------------------------------
-- NOT VALID: se exige a los datos nuevos sin rechazar los registros antiguos.
ALTER TABLE cita_medica DROP CONSTRAINT IF EXISTS chk_cita_estado;
ALTER TABLE cita_medica ADD CONSTRAINT chk_cita_estado
    CHECK (estado IS NOT NULL AND estado IN ('Agendada', 'Finalizada', 'Cancelada')) NOT VALID;

-- Sustituye al trigger original, que solo revisaba el choque del médico y
-- dejaba pasar dos reservas simultáneas del mismo cupo.
CREATE OR REPLACE FUNCTION fn_validar_cita() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF OLD.estado IN ('Finalizada', 'Cancelada')
           AND (NEW.estado, NEW.fecha, NEW.hora_inicio, NEW.hora_fin, NEW.id_medico, NEW.id_paciente)
               IS DISTINCT FROM
               (OLD.estado, OLD.fecha, OLD.hora_inicio, OLD.hora_fin, OLD.id_medico, OLD.id_paciente) THEN
            RAISE EXCEPTION 'La cita ya está finalizada o cancelada y no se puede modificar.';
        END IF;
        -- Atender o cancelar no vuelve a validar la agenda.
        IF (NEW.fecha, NEW.hora_inicio, NEW.hora_fin, NEW.id_medico, NEW.id_paciente, NEW.id_especialidad)
           IS NOT DISTINCT FROM
           (OLD.fecha, OLD.hora_inicio, OLD.hora_fin, OLD.id_medico, OLD.id_paciente, OLD.id_especialidad) THEN
            RETURN NEW;
        END IF;
    END IF;
    IF NEW.estado IS DISTINCT FROM 'Agendada' THEN
        RETURN NEW;
    END IF;

    -- Quien reserva primero bloquea al médico y al paciente hasta terminar;
    -- la segunda reserva espera y luego ve la cita ya guardada.
    PERFORM pg_advisory_xact_lock(3601, NEW.id_medico);
    PERFORM pg_advisory_xact_lock(3602, NEW.id_paciente);

    IF NEW.fecha < CURRENT_DATE THEN
        RAISE EXCEPTION 'La fecha de la cita no puede ser anterior a hoy.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM medico m JOIN persona p USING (id_persona)
                   WHERE m.id_medico = NEW.id_medico AND p.estado) THEN
        RAISE EXCEPTION 'El médico seleccionado está inactivo.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM paciente pa JOIN persona p USING (id_persona)
                   WHERE pa.id_paciente = NEW.id_paciente AND p.estado) THEN
        RAISE EXCEPTION 'El paciente seleccionado está inactivo.';
    END IF;
    IF NEW.id_especialidad IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM medico_especialidad
        WHERE id_medico = NEW.id_medico AND id_especialidad = NEW.id_especialidad) THEN
        RAISE EXCEPTION 'El médico no atiende la especialidad seleccionada.';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM horario_medico
        WHERE id_medico = NEW.id_medico
          AND dia_semana = EXTRACT(ISODOW FROM NEW.fecha)
          AND NEW.hora_inicio >= hora_inicio AND NEW.hora_fin <= hora_fin) THEN
        RAISE EXCEPTION 'La cita está fuera del horario de atención del médico.';
    END IF;
    IF EXISTS (
        SELECT 1 FROM cita_medica
        WHERE id_medico = NEW.id_medico AND fecha = NEW.fecha AND estado = 'Agendada'
          AND id_cita <> NEW.id_cita
          AND NEW.hora_inicio < hora_fin AND NEW.hora_fin > hora_inicio) THEN
        RAISE EXCEPTION 'Conflicto de Agenda para este médico.';
    END IF;
    IF EXISTS (
        SELECT 1 FROM cita_medica
        WHERE id_paciente = NEW.id_paciente AND fecha = NEW.fecha AND estado = 'Agendada'
          AND id_cita <> NEW.id_cita
          AND NEW.hora_inicio < hora_fin AND NEW.hora_fin > hora_inicio) THEN
        RAISE EXCEPTION 'Conflicto de Agenda para este paciente.';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validar_solapamiento ON cita_medica;
DROP TRIGGER IF EXISTS trg_validar_cita ON cita_medica;
CREATE TRIGGER trg_validar_cita BEFORE INSERT OR UPDATE ON cita_medica
    FOR EACH ROW EXECUTE FUNCTION fn_validar_cita();
DROP FUNCTION IF EXISTS fn_validar_choque_citas();

CREATE INDEX IF NOT EXISTS idx_cita_medico_fecha ON cita_medica (id_medico, fecha);
CREATE INDEX IF NOT EXISTS idx_cita_paciente_fecha ON cita_medica (id_paciente, fecha);

-- ---------------------------------------------------------------------
-- RF_05 y RF_07: no dar de baja a quien tiene citas pendientes
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validar_baja_persona() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.estado AND NEW.estado IS NOT TRUE THEN
        IF EXISTS (SELECT 1 FROM cita_medica c JOIN medico m USING (id_medico)
                   WHERE m.id_persona = NEW.id_persona AND c.estado = 'Agendada' AND c.fecha >= CURRENT_DATE) THEN
            RAISE EXCEPTION 'El médico tiene citas pendientes. Reprográmelas o cancélelas antes de darlo de baja.';
        END IF;
        IF EXISTS (SELECT 1 FROM cita_medica c JOIN paciente p USING (id_paciente)
                   WHERE p.id_persona = NEW.id_persona AND c.estado = 'Agendada' AND c.fecha >= CURRENT_DATE) THEN
            RAISE EXCEPTION 'El paciente tiene citas pendientes. Cancélelas antes de darlo de baja.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validar_baja_persona ON persona;
CREATE TRIGGER trg_validar_baja_persona BEFORE UPDATE OF estado ON persona
    FOR EACH ROW EXECUTE FUNCTION fn_validar_baja_persona();

-- ---------------------------------------------------------------------
-- RF_04: no dar de baja una especialidad en uso
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validar_baja_especialidad() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.estado AND NEW.estado IS NOT TRUE AND (
        EXISTS (SELECT 1 FROM medico_especialidad WHERE id_especialidad = NEW.id_especialidad)
        OR EXISTS (SELECT 1 FROM cita_medica WHERE id_especialidad = NEW.id_especialidad
                   AND estado = 'Agendada' AND fecha >= CURRENT_DATE)) THEN
        RAISE EXCEPTION 'La especialidad tiene médicos vinculados o citas pendientes.';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validar_baja_especialidad ON especialidad;
CREATE TRIGGER trg_validar_baja_especialidad BEFORE UPDATE OF estado ON especialidad
    FOR EACH ROW EXECUTE FUNCTION fn_validar_baja_especialidad();

-- ---------------------------------------------------------------------
-- RF_08: no quitar un bloque de horario que ya tiene citas
-- ---------------------------------------------------------------------
-- La API borra y vuelve a crear los bloques, por eso se revisa al confirmar.
CREATE OR REPLACE FUNCTION fn_validar_cambio_horario() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM cita_medica c
        WHERE c.id_medico = OLD.id_medico AND c.estado = 'Agendada' AND c.fecha >= CURRENT_DATE
          AND EXTRACT(ISODOW FROM c.fecha) = OLD.dia_semana
          AND c.hora_inicio >= OLD.hora_inicio AND c.hora_fin <= OLD.hora_fin
          AND NOT EXISTS (
              SELECT 1 FROM horario_medico h
              WHERE h.id_medico = c.id_medico AND h.dia_semana = OLD.dia_semana
                AND c.hora_inicio >= h.hora_inicio AND c.hora_fin <= h.hora_fin)) THEN
        RAISE EXCEPTION 'El horario tiene citas agendadas. Reprográmelas antes de cambiarlo.';
    END IF;
    RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_validar_cambio_horario ON horario_medico;
CREATE CONSTRAINT TRIGGER trg_validar_cambio_horario AFTER UPDATE OR DELETE ON horario_medico
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fn_validar_cambio_horario();

-- ---------------------------------------------------------------------
-- RF_10: el historial se oculta, no se borra
-- ---------------------------------------------------------------------
ALTER TABLE historial_medico ADD COLUMN IF NOT EXISTS estado boolean NOT NULL DEFAULT true;
CREATE OR REPLACE FUNCTION fn_historial_sin_borrado() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'El historial clínico no se puede borrar; use la baja lógica.';
END;
$$;
DROP TRIGGER IF EXISTS trg_historial_sin_borrado ON historial_medico;
CREATE TRIGGER trg_historial_sin_borrado BEFORE DELETE ON historial_medico
    FOR EACH ROW EXECUTE FUNCTION fn_historial_sin_borrado();

-- ---------------------------------------------------------------------
-- RF_11: rangos de signos vitales
-- ---------------------------------------------------------------------
-- La ERS pide rangos aceptables pero no dice cuáles. Estos son una propuesta
-- amplia para detectar errores de digitación; el equipo debe aprobarlos.
CREATE OR REPLACE FUNCTION fn_validar_signos_vitales() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.estatura NOT BETWEEN 0.30 AND 2.50 THEN
        RAISE EXCEPTION 'La estatura debe estar entre 0.30 y 2.50 metros.';
    ELSIF NEW.peso NOT BETWEEN 0.5 AND 400 THEN
        RAISE EXCEPTION 'El peso debe estar entre 0.5 y 400 kilogramos.';
    ELSIF NEW.temperatura NOT BETWEEN 25 AND 45 THEN
        RAISE EXCEPTION 'La temperatura debe estar entre 25 y 45 grados.';
    ELSIF NEW.frec_cardiaca NOT BETWEEN 20 AND 300 THEN
        RAISE EXCEPTION 'La frecuencia cardíaca debe estar entre 20 y 300 latidos por minuto.';
    ELSIF NEW.saturacion NOT BETWEEN 30 AND 100 THEN
        RAISE EXCEPTION 'La saturación de oxígeno debe estar entre 30 y 100 por ciento.';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validar_signos_vitales ON historial_medico;
CREATE TRIGGER trg_validar_signos_vitales
    BEFORE INSERT OR UPDATE OF estatura, peso, temperatura, frec_cardiaca, saturacion ON historial_medico
    FOR EACH ROW EXECUTE FUNCTION fn_validar_signos_vitales();
COMMIT;
