-- Corrige tres huecos que encontró el modelo formal (modelo/).
-- Ejecutar después de 04, 05 y 06. Se puede repetir sin perder datos.
BEGIN;
SET LOCAL search_path = public;
SET LOCAL client_min_messages = warning;

-- RF_06: tampoco se agenda hoy en una hora que ya pasó. Va antes que
-- trg_validar_cita y no revisa las citas que se atienden o se cancelan.
CREATE OR REPLACE FUNCTION fn_validar_hora_cita() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND (NEW.fecha, NEW.hora_inicio) IS NOT DISTINCT FROM (OLD.fecha, OLD.hora_inicio) THEN
        RETURN NEW;
    END IF;
    IF NEW.estado = 'Agendada' AND NEW.fecha = CURRENT_DATE
       AND NEW.hora_inicio < date_trunc('minute', LOCALTIMESTAMP)::time THEN
        RAISE EXCEPTION 'La hora de la cita ya pasó.';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validar_hora_cita ON cita_medica;
CREATE TRIGGER trg_validar_hora_cita BEFORE INSERT OR UPDATE ON cita_medica
    FOR EACH ROW EXECUTE FUNCTION fn_validar_hora_cita();

-- RF_02 y RF_09: el historial solo se une a una cita del mismo médico y paciente.
-- Antes, un médico podía finalizar así la cita de otro.
CREATE OR REPLACE FUNCTION fn_validar_cita_historial() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.id_cita IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM cita_medica
        WHERE id_cita = NEW.id_cita AND id_medico = NEW.id_medico
          AND id_paciente = NEW.id_paciente AND estado <> 'Cancelada') THEN
        RAISE EXCEPTION 'La cita no corresponde a este médico y paciente, o está cancelada.';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_validar_cita_historial ON historial_medico;
CREATE TRIGGER trg_validar_cita_historial
    BEFORE INSERT OR UPDATE OF id_cita, id_medico, id_paciente ON historial_medico
    FOR EACH ROW EXECUTE FUNCTION fn_validar_cita_historial();

-- RF_05, RF_07 y RF_08: la baja y el cambio de horario usan los mismos bloqueos
-- que la reserva. Así, una espera a la otra y ve lo que guardó.
-- Los nombres empiezan con trg_bloquear para ejecutarse antes que trg_validar.
CREATE OR REPLACE FUNCTION fn_bloquear_persona() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.estado AND NEW.estado IS NOT TRUE THEN
        PERFORM pg_advisory_xact_lock(3601, id_medico) FROM medico WHERE id_persona = NEW.id_persona;
        PERFORM pg_advisory_xact_lock(3602, id_paciente) FROM paciente WHERE id_persona = NEW.id_persona;
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_bloquear_persona ON persona;
CREATE TRIGGER trg_bloquear_persona BEFORE UPDATE OF estado ON persona
    FOR EACH ROW EXECUTE FUNCTION fn_bloquear_persona();

CREATE OR REPLACE FUNCTION fn_bloquear_horario() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(3601, OLD.id_medico);
    RETURN COALESCE(NEW, OLD);
END;
$$;
DROP TRIGGER IF EXISTS trg_bloquear_horario ON horario_medico;
CREATE TRIGGER trg_bloquear_horario BEFORE UPDATE OR DELETE ON horario_medico
    FOR EACH ROW EXECUTE FUNCTION fn_bloquear_horario();
COMMIT;
