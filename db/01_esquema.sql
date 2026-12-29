-- Esquema original de Salud360. Se quitaron los datos personales del respaldo;
-- solo se conserva el catálogo CIE-10.
--
-- PostgreSQL database dump
--

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.3

-- Started on 2026-08-04 11:50:52

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 244 (class 1255 OID 58946)
-- Name: fn_asignar_rol_usuario(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_asignar_rol_usuario() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF TG_TABLE_NAME = 'medico' THEN
        UPDATE public.usuario 
        SET rol_usuario = 'Medico' 
        WHERE id_usuario = NEW.id_usuario;
        
    ELSIF TG_TABLE_NAME = 'recepcionista' THEN
        UPDATE public.usuario 
        SET rol_usuario = 'Recepcionista' 
        WHERE id_usuario = NEW.id_usuario;
    END IF;
    
    RETURN NEW;
END;
$$;



--
-- TOC entry 241 (class 1255 OID 58940)
-- Name: fn_validar_cedula(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_validar_cedula() RETURNS trigger
    LANGUAGE plpgsql
    AS $_$
BEGIN
    IF NEW.cedula !~ '^[0-9]{10}$' THEN RAISE EXCEPTION 'La cédula debe tener exactamente 10 dígitos numéricos.'; END IF;
    RETURN NEW;
END;
$_$;



--
-- TOC entry 243 (class 1255 OID 58944)
-- Name: fn_validar_choque_citas(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_validar_choque_citas() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE conflicto INT;
BEGIN
    SELECT COUNT(*) INTO conflicto FROM public.cita_medica
    WHERE id_medico = NEW.id_medico AND fecha = NEW.fecha AND estado NOT IN ('Cancelada', 'Finalizada') AND id_cita != COALESCE(NEW.id_cita, -1)
      AND ((NEW.hora_inicio >= hora_inicio AND NEW.hora_inicio < hora_fin) OR (NEW.hora_fin > hora_inicio AND NEW.hora_fin <= hora_fin) OR (NEW.hora_inicio <= hora_inicio AND NEW.hora_fin >= hora_fin));
    IF conflicto > 0 THEN RAISE EXCEPTION 'Conflicto de Agenda para este médico.'; END IF;
    RETURN NEW;
END;
$$;



--
-- TOC entry 242 (class 1255 OID 58942)
-- Name: fn_validar_fecha_nacimiento(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_validar_fecha_nacimiento() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.fecha_nacimiento > CURRENT_DATE THEN
        RAISE EXCEPTION 'La fecha de nacimiento no puede ser mayor a la fecha actual.';
    END IF;
    RETURN NEW;
END;
$$;



SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 237 (class 1259 OID 58856)
-- Name: cita_medica; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cita_medica (
    id_cita integer NOT NULL,
    id_paciente integer NOT NULL,
    id_medico integer NOT NULL,
    id_especialidad integer,
    fecha date NOT NULL,
    hora_inicio time without time zone NOT NULL,
    hora_fin time without time zone NOT NULL,
    estado character varying(20) DEFAULT 'Agendada'::character varying,
    observaciones text,
    creado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_cita_orden CHECK ((hora_inicio < hora_fin))
);



--
-- TOC entry 236 (class 1259 OID 58855)
-- Name: cita_medica_id_cita_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.cita_medica_id_cita_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5174 (class 0 OID 0)
-- Dependencies: 236
-- Name: cita_medica_id_cita_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.cita_medica_id_cita_seq OWNED BY public.cita_medica.id_cita;


--
-- TOC entry 232 (class 1259 OID 58805)
-- Name: diagnostico; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.diagnostico (
    id_diagnostico integer NOT NULL,
    codigo character varying(20) NOT NULL,
    nombre character varying(150) NOT NULL,
    descripcion text
);



--
-- TOC entry 231 (class 1259 OID 58804)
-- Name: diagnostico_id_diagnostico_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.diagnostico_id_diagnostico_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5175 (class 0 OID 0)
-- Dependencies: 231
-- Name: diagnostico_id_diagnostico_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.diagnostico_id_diagnostico_seq OWNED BY public.diagnostico.id_diagnostico;


--
-- TOC entry 230 (class 1259 OID 58793)
-- Name: especialidad; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.especialidad (
    id_especialidad integer NOT NULL,
    nombre character varying(200) NOT NULL,
    descripcion text,
    estado boolean DEFAULT true
);



--
-- TOC entry 229 (class 1259 OID 58792)
-- Name: especialidad_id_especialidad_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.especialidad_id_especialidad_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5176 (class 0 OID 0)
-- Dependencies: 229
-- Name: especialidad_id_especialidad_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.especialidad_id_especialidad_seq OWNED BY public.especialidad.id_especialidad;


--
-- TOC entry 240 (class 1259 OID 58923)
-- Name: historial_diagnostico; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.historial_diagnostico (
    id_historial integer NOT NULL,
    id_diagnostico integer NOT NULL
);



--
-- TOC entry 239 (class 1259 OID 58889)
-- Name: historial_medico; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.historial_medico (
    id_historial integer NOT NULL,
    id_paciente integer NOT NULL,
    id_medico integer NOT NULL,
    id_especialidad integer,
    id_cita integer,
    estatura numeric(5,2),
    peso numeric(5,2),
    imc numeric(5,2) GENERATED ALWAYS AS ((peso / (estatura * estatura))) STORED,
    tipo_sangre character varying(5),
    presion_arterial character varying(20),
    frec_cardiaca integer,
    temperatura numeric(4,1),
    saturacion integer,
    motivo text,
    antecedentes text,
    observaciones text,
    plan_tratamiento text,
    CONSTRAINT chk_estatura CHECK ((estatura > (0)::numeric)),
    CONSTRAINT chk_peso CHECK ((peso > (0)::numeric))
);



--
-- TOC entry 238 (class 1259 OID 58888)
-- Name: historial_medico_id_historial_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.historial_medico_id_historial_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5177 (class 0 OID 0)
-- Dependencies: 238
-- Name: historial_medico_id_historial_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.historial_medico_id_historial_seq OWNED BY public.historial_medico.id_historial;


--
-- TOC entry 234 (class 1259 OID 58819)
-- Name: horario_medico; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.horario_medico (
    id_horario integer NOT NULL,
    id_medico integer NOT NULL,
    dia_semana integer NOT NULL,
    hora_inicio time without time zone NOT NULL,
    hora_fin time without time zone NOT NULL,
    duracion integer GENERATED ALWAYS AS (((EXTRACT(epoch FROM (hora_fin - hora_inicio)) / (60)::numeric))::integer) STORED,
    CONSTRAINT chk_horario_orden CHECK ((hora_inicio < hora_fin)),
    CONSTRAINT horario_medico_dia_semana_check CHECK (((dia_semana >= 1) AND (dia_semana <= 7)))
);



--
-- TOC entry 233 (class 1259 OID 58818)
-- Name: horario_medico_id_horario_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.horario_medico_id_horario_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5178 (class 0 OID 0)
-- Dependencies: 233
-- Name: horario_medico_id_horario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.horario_medico_id_horario_seq OWNED BY public.horario_medico.id_horario;


--
-- TOC entry 226 (class 1259 OID 58750)
-- Name: medico; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.medico (
    id_medico integer NOT NULL,
    id_usuario integer NOT NULL,
    id_persona integer NOT NULL,
    numero_licencia character varying(100) NOT NULL
);



--
-- TOC entry 235 (class 1259 OID 58838)
-- Name: medico_especialidad; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.medico_especialidad (
    id_medico integer NOT NULL,
    id_especialidad integer NOT NULL
);



--
-- TOC entry 225 (class 1259 OID 58749)
-- Name: medico_id_medico_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.medico_id_medico_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5179 (class 0 OID 0)
-- Dependencies: 225
-- Name: medico_id_medico_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.medico_id_medico_seq OWNED BY public.medico.id_medico;


--
-- TOC entry 222 (class 1259 OID 58711)
-- Name: paciente; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.paciente (
    id_paciente integer NOT NULL,
    id_persona integer NOT NULL,
    fecha_nacimiento date NOT NULL,
    sexo character(1),
    direccion character varying(255),
    CONSTRAINT paciente_sexo_check CHECK ((sexo = ANY (ARRAY['M'::bpchar, 'F'::bpchar])))
);



--
-- TOC entry 221 (class 1259 OID 58710)
-- Name: paciente_id_paciente_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.paciente_id_paciente_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5180 (class 0 OID 0)
-- Dependencies: 221
-- Name: paciente_id_paciente_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.paciente_id_paciente_seq OWNED BY public.paciente.id_paciente;


--
-- TOC entry 220 (class 1259 OID 58697)
-- Name: persona; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.persona (
    id_persona integer NOT NULL,
    cedula character varying(10) NOT NULL,
    nombres character varying(200) NOT NULL,
    apellidos character varying(200) NOT NULL,
    telefono character varying(50),
    estado boolean DEFAULT true
);



--
-- TOC entry 219 (class 1259 OID 58696)
-- Name: persona_id_persona_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.persona_id_persona_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5181 (class 0 OID 0)
-- Dependencies: 219
-- Name: persona_id_persona_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.persona_id_persona_seq OWNED BY public.persona.id_persona;


--
-- TOC entry 228 (class 1259 OID 58777)
-- Name: recepcionista; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.recepcionista (
    id_recepcionista integer NOT NULL,
    id_usuario integer NOT NULL
);



--
-- TOC entry 227 (class 1259 OID 58776)
-- Name: recepcionista_id_recepcionista_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.recepcionista_id_recepcionista_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5182 (class 0 OID 0)
-- Dependencies: 227
-- Name: recepcionista_id_recepcionista_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.recepcionista_id_recepcionista_seq OWNED BY public.recepcionista.id_recepcionista;


--
-- TOC entry 224 (class 1259 OID 58729)
-- Name: usuario; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.usuario (
    id_usuario integer NOT NULL,
    id_persona integer NOT NULL,
    correo_electronico character varying(150) NOT NULL,
    contrasena character varying(255) NOT NULL,
    rol_usuario character varying(50) DEFAULT 'Pendiente'::character varying
);



--
-- TOC entry 223 (class 1259 OID 58728)
-- Name: usuario_id_usuario_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.usuario_id_usuario_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;



--
-- TOC entry 5183 (class 0 OID 0)
-- Dependencies: 223
-- Name: usuario_id_usuario_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.usuario_id_usuario_seq OWNED BY public.usuario.id_usuario;


--
-- TOC entry 4925 (class 2604 OID 58859)
-- Name: cita_medica id_cita; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cita_medica ALTER COLUMN id_cita SET DEFAULT nextval('public.cita_medica_id_cita_seq'::regclass);


--
-- TOC entry 4922 (class 2604 OID 58808)
-- Name: diagnostico id_diagnostico; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.diagnostico ALTER COLUMN id_diagnostico SET DEFAULT nextval('public.diagnostico_id_diagnostico_seq'::regclass);


--
-- TOC entry 4920 (class 2604 OID 58796)
-- Name: especialidad id_especialidad; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.especialidad ALTER COLUMN id_especialidad SET DEFAULT nextval('public.especialidad_id_especialidad_seq'::regclass);


--
-- TOC entry 4928 (class 2604 OID 58892)
-- Name: historial_medico id_historial; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_medico ALTER COLUMN id_historial SET DEFAULT nextval('public.historial_medico_id_historial_seq'::regclass);


--
-- TOC entry 4923 (class 2604 OID 58822)
-- Name: horario_medico id_horario; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.horario_medico ALTER COLUMN id_horario SET DEFAULT nextval('public.horario_medico_id_horario_seq'::regclass);


--
-- TOC entry 4918 (class 2604 OID 58753)
-- Name: medico id_medico; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico ALTER COLUMN id_medico SET DEFAULT nextval('public.medico_id_medico_seq'::regclass);


--
-- TOC entry 4915 (class 2604 OID 58714)
-- Name: paciente id_paciente; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paciente ALTER COLUMN id_paciente SET DEFAULT nextval('public.paciente_id_paciente_seq'::regclass);


--
-- TOC entry 4913 (class 2604 OID 58700)
-- Name: persona id_persona; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.persona ALTER COLUMN id_persona SET DEFAULT nextval('public.persona_id_persona_seq'::regclass);


--
-- TOC entry 4919 (class 2604 OID 58780)
-- Name: recepcionista id_recepcionista; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recepcionista ALTER COLUMN id_recepcionista SET DEFAULT nextval('public.recepcionista_id_recepcionista_seq'::regclass);


--
-- TOC entry 4916 (class 2604 OID 58732)
-- Name: usuario id_usuario; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuario ALTER COLUMN id_usuario SET DEFAULT nextval('public.usuario_id_usuario_seq'::regclass);


--
-- TOC entry 5165 (class 0 OID 58856)
-- Dependencies: 237
-- Data for Name: cita_medica; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5160 (class 0 OID 58805)
-- Dependencies: 232
-- Data for Name: diagnostico; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.diagnostico (id_diagnostico, codigo, nombre, descripcion) FROM stdin;
1	I10	Hipertensión esencial (primaria)	Presión arterial alta sin una causa médica secundaria identificable.
2	E11.9	Diabetes mellitus tipo 2 sin complicaciones	Diabetes tipo 2 que no presenta complicaciones sistémicas agudas o crónicas reportadas.
3	J01.9	Sinusitis aguda, no especificada	Inflamación de los senos paranasales de aparición reciente y causa no especificada.
4	J03.9	Amigdalitis aguda, no especificada	Infección o inflamación aguda de las amígdalas, comúnmente de origen viral o bacteriano.
5	J45.9	Asma, no especificada	Trastorno inflamatorio crónico de las vías respiratorias que causa episodios de sibilancias y disnea.
6	K21.9	Enfermedad del reflujo gastroesofágico sin esofagitis	Reflujo del contenido estomacal hacia el esófago que produce síntomas sin daño visible en la mucosa.
7	N39.0	Infección de vías urinarias, sitio no especificado	Presencia de microorganismos patógenos en el tracto urinario sin especificar su localización exacta.
8	A09	Diarrea y gastroenteritis de presunto origen infeccioso	Inflamación del estómago e intestinos causada por bacterias, virus o parásitos no identificados.
9	M54.5	Lumbago no especificado	Dolor en la región lumbar baja de la espalda sin una patología específica detallada.
10	G43.9	Migraña, no especificada	Dolor de cabeza pulsátil, generalmente unilateral, asociado a náuseas o sensibilidad a la luz y sonido.
11	F41.1	Trastorno de ansiedad generalizada	Ansiedad y preocupación excesiva, crónica y difícil de controlar sobre diversos eventos o actividades.
12	F32.9	Episodio depresivo, no especificado	Estado de ánimo deprimido, pérdida de interés y disminución de la energía sin clasificación de severidad.
13	J20.9	Bronquitis aguda, no especificada	Inflamación del árbol traqueobronquial de corta duración, generalmente secundaria a infección respiratoria.
14	H10.9	Conjuntivitis, no especificada	Inflamación de la conjuntiva ocular, manifestada por enrojecimiento, picor o secreción.
15	R51	Cefalea	Dolor de cabeza crónico o agudo de etiología inespecífica, utilizado como síntoma principal.
16	K29.7	Gastritis, no especificada	Inflamación aguda o crónica de la mucosa gástrica de origen no determinado.
17	B35.1	Tiña de las uñas (Onicomicosis)	Infección fúngica de las uñas de las manos o los pies que causa decoloración y engrosamiento.
18	L20.9	Dermatitis atópica, no especificada	Enfermedad inflamatoria crónica de la piel caracterizada por prurito intenso y lesiones eccematosas.
19	R04.0	Epistaxis	Hemorragia aguda proveniente de las fosas nasales, cavidad nasal o nasofaringe.
20	Z00.0	Examen médico general	Consulta para revisión de salud general en un paciente sin quejas actuales ni diagnósticos previos conocidos.
\.


--
-- TOC entry 5158 (class 0 OID 58793)
-- Dependencies: 230
-- Data for Name: especialidad; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5168 (class 0 OID 58923)
-- Dependencies: 240
-- Data for Name: historial_diagnostico; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5167 (class 0 OID 58889)
-- Dependencies: 239
-- Data for Name: historial_medico; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5162 (class 0 OID 58819)
-- Dependencies: 234
-- Data for Name: horario_medico; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5154 (class 0 OID 58750)
-- Dependencies: 226
-- Data for Name: medico; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5163 (class 0 OID 58838)
-- Dependencies: 235
-- Data for Name: medico_especialidad; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5150 (class 0 OID 58711)
-- Dependencies: 222
-- Data for Name: paciente; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5148 (class 0 OID 58697)
-- Dependencies: 220
-- Data for Name: persona; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5156 (class 0 OID 58777)
-- Dependencies: 228
-- Data for Name: recepcionista; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5152 (class 0 OID 58729)
-- Dependencies: 224
-- Data for Name: usuario; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- TOC entry 5184 (class 0 OID 0)
-- Dependencies: 236
-- Name: cita_medica_id_cita_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 5185 (class 0 OID 0)
-- Dependencies: 231
-- Name: diagnostico_id_diagnostico_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.diagnostico_id_diagnostico_seq', 20, true);


--
-- TOC entry 5186 (class 0 OID 0)
-- Dependencies: 229
-- Name: especialidad_id_especialidad_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 5187 (class 0 OID 0)
-- Dependencies: 238
-- Name: historial_medico_id_historial_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 5188 (class 0 OID 0)
-- Dependencies: 233
-- Name: horario_medico_id_horario_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 5189 (class 0 OID 0)
-- Dependencies: 225
-- Name: medico_id_medico_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 5190 (class 0 OID 0)
-- Dependencies: 221
-- Name: paciente_id_paciente_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 5191 (class 0 OID 0)
-- Dependencies: 219
-- Name: persona_id_persona_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 5192 (class 0 OID 0)
-- Dependencies: 227
-- Name: recepcionista_id_recepcionista_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 5193 (class 0 OID 0)
-- Dependencies: 223
-- Name: usuario_id_usuario_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--



--
-- TOC entry 4973 (class 2606 OID 58872)
-- Name: cita_medica cita_medica_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cita_medica
    ADD CONSTRAINT cita_medica_pkey PRIMARY KEY (id_cita);


--
-- TOC entry 4965 (class 2606 OID 58817)
-- Name: diagnostico diagnostico_codigo_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.diagnostico
    ADD CONSTRAINT diagnostico_codigo_key UNIQUE (codigo);


--
-- TOC entry 4967 (class 2606 OID 58815)
-- Name: diagnostico diagnostico_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.diagnostico
    ADD CONSTRAINT diagnostico_pkey PRIMARY KEY (id_diagnostico);


--
-- TOC entry 4963 (class 2606 OID 58803)
-- Name: especialidad especialidad_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.especialidad
    ADD CONSTRAINT especialidad_pkey PRIMARY KEY (id_especialidad);


--
-- TOC entry 4977 (class 2606 OID 58929)
-- Name: historial_diagnostico historial_diagnostico_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_diagnostico
    ADD CONSTRAINT historial_diagnostico_pkey PRIMARY KEY (id_historial, id_diagnostico);


--
-- TOC entry 4975 (class 2606 OID 58902)
-- Name: historial_medico historial_medico_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_medico
    ADD CONSTRAINT historial_medico_pkey PRIMARY KEY (id_historial);


--
-- TOC entry 4969 (class 2606 OID 58832)
-- Name: horario_medico horario_medico_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.horario_medico
    ADD CONSTRAINT horario_medico_pkey PRIMARY KEY (id_horario);


--
-- TOC entry 4971 (class 2606 OID 58844)
-- Name: medico_especialidad medico_especialidad_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico_especialidad
    ADD CONSTRAINT medico_especialidad_pkey PRIMARY KEY (id_medico, id_especialidad);


--
-- TOC entry 4951 (class 2606 OID 58763)
-- Name: medico medico_id_persona_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico
    ADD CONSTRAINT medico_id_persona_key UNIQUE (id_persona);


--
-- TOC entry 4953 (class 2606 OID 58761)
-- Name: medico medico_id_usuario_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico
    ADD CONSTRAINT medico_id_usuario_key UNIQUE (id_usuario);


--
-- TOC entry 4955 (class 2606 OID 58765)
-- Name: medico medico_numero_licencia_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico
    ADD CONSTRAINT medico_numero_licencia_key UNIQUE (numero_licencia);


--
-- TOC entry 4957 (class 2606 OID 58759)
-- Name: medico medico_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico
    ADD CONSTRAINT medico_pkey PRIMARY KEY (id_medico);


--
-- TOC entry 4941 (class 2606 OID 58722)
-- Name: paciente paciente_id_persona_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paciente
    ADD CONSTRAINT paciente_id_persona_key UNIQUE (id_persona);


--
-- TOC entry 4943 (class 2606 OID 58720)
-- Name: paciente paciente_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paciente
    ADD CONSTRAINT paciente_pkey PRIMARY KEY (id_paciente);


--
-- TOC entry 4937 (class 2606 OID 58709)
-- Name: persona persona_cedula_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.persona
    ADD CONSTRAINT persona_cedula_key UNIQUE (cedula);


--
-- TOC entry 4939 (class 2606 OID 58707)
-- Name: persona persona_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.persona
    ADD CONSTRAINT persona_pkey PRIMARY KEY (id_persona);


--
-- TOC entry 4959 (class 2606 OID 58786)
-- Name: recepcionista recepcionista_id_usuario_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recepcionista
    ADD CONSTRAINT recepcionista_id_usuario_key UNIQUE (id_usuario);


--
-- TOC entry 4961 (class 2606 OID 58784)
-- Name: recepcionista recepcionista_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recepcionista
    ADD CONSTRAINT recepcionista_pkey PRIMARY KEY (id_recepcionista);


--
-- TOC entry 4945 (class 2606 OID 58743)
-- Name: usuario usuario_correo_electronico_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_correo_electronico_key UNIQUE (correo_electronico);


--
-- TOC entry 4947 (class 2606 OID 58741)
-- Name: usuario usuario_id_persona_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_id_persona_key UNIQUE (id_persona);


--
-- TOC entry 4949 (class 2606 OID 58739)
-- Name: usuario usuario_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_pkey PRIMARY KEY (id_usuario);


--
-- TOC entry 4997 (class 2620 OID 58947)
-- Name: medico trg_asignar_rol_medico; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_asignar_rol_medico AFTER INSERT ON public.medico FOR EACH ROW EXECUTE FUNCTION public.fn_asignar_rol_usuario();


--
-- TOC entry 4998 (class 2620 OID 58948)
-- Name: recepcionista trg_asignar_rol_recepcionista; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_asignar_rol_recepcionista AFTER INSERT ON public.recepcionista FOR EACH ROW EXECUTE FUNCTION public.fn_asignar_rol_usuario();


--
-- TOC entry 4995 (class 2620 OID 58941)
-- Name: persona trg_valida_cedula; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_valida_cedula BEFORE INSERT OR UPDATE ON public.persona FOR EACH ROW EXECUTE FUNCTION public.fn_validar_cedula();


--
-- TOC entry 4996 (class 2620 OID 58943)
-- Name: paciente trg_valida_fecha_nacimiento; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_valida_fecha_nacimiento BEFORE INSERT OR UPDATE ON public.paciente FOR EACH ROW EXECUTE FUNCTION public.fn_validar_fecha_nacimiento();


--
-- TOC entry 4999 (class 2620 OID 58945)
-- Name: cita_medica trg_validar_solapamiento; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_validar_solapamiento BEFORE INSERT OR UPDATE ON public.cita_medica FOR EACH ROW EXECUTE FUNCTION public.fn_validar_choque_citas();


--
-- TOC entry 4986 (class 2606 OID 58883)
-- Name: cita_medica cita_medica_id_especialidad_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cita_medica
    ADD CONSTRAINT cita_medica_id_especialidad_fkey FOREIGN KEY (id_especialidad) REFERENCES public.especialidad(id_especialidad) ON DELETE SET NULL;


--
-- TOC entry 4987 (class 2606 OID 58878)
-- Name: cita_medica cita_medica_id_medico_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cita_medica
    ADD CONSTRAINT cita_medica_id_medico_fkey FOREIGN KEY (id_medico) REFERENCES public.medico(id_medico) ON DELETE RESTRICT;


--
-- TOC entry 4988 (class 2606 OID 58873)
-- Name: cita_medica cita_medica_id_paciente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cita_medica
    ADD CONSTRAINT cita_medica_id_paciente_fkey FOREIGN KEY (id_paciente) REFERENCES public.paciente(id_paciente) ON DELETE RESTRICT;


--
-- TOC entry 4993 (class 2606 OID 58935)
-- Name: historial_diagnostico historial_diagnostico_id_diagnostico_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_diagnostico
    ADD CONSTRAINT historial_diagnostico_id_diagnostico_fkey FOREIGN KEY (id_diagnostico) REFERENCES public.diagnostico(id_diagnostico) ON DELETE RESTRICT;


--
-- TOC entry 4994 (class 2606 OID 58930)
-- Name: historial_diagnostico historial_diagnostico_id_historial_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_diagnostico
    ADD CONSTRAINT historial_diagnostico_id_historial_fkey FOREIGN KEY (id_historial) REFERENCES public.historial_medico(id_historial) ON DELETE CASCADE;


--
-- TOC entry 4989 (class 2606 OID 58918)
-- Name: historial_medico historial_medico_id_cita_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_medico
    ADD CONSTRAINT historial_medico_id_cita_fkey FOREIGN KEY (id_cita) REFERENCES public.cita_medica(id_cita) ON DELETE SET NULL;


--
-- TOC entry 4990 (class 2606 OID 58913)
-- Name: historial_medico historial_medico_id_especialidad_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_medico
    ADD CONSTRAINT historial_medico_id_especialidad_fkey FOREIGN KEY (id_especialidad) REFERENCES public.especialidad(id_especialidad) ON DELETE SET NULL;


--
-- TOC entry 4991 (class 2606 OID 58908)
-- Name: historial_medico historial_medico_id_medico_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_medico
    ADD CONSTRAINT historial_medico_id_medico_fkey FOREIGN KEY (id_medico) REFERENCES public.medico(id_medico) ON DELETE RESTRICT;


--
-- TOC entry 4992 (class 2606 OID 58903)
-- Name: historial_medico historial_medico_id_paciente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.historial_medico
    ADD CONSTRAINT historial_medico_id_paciente_fkey FOREIGN KEY (id_paciente) REFERENCES public.paciente(id_paciente) ON DELETE RESTRICT;


--
-- TOC entry 4983 (class 2606 OID 58833)
-- Name: horario_medico horario_medico_id_medico_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.horario_medico
    ADD CONSTRAINT horario_medico_id_medico_fkey FOREIGN KEY (id_medico) REFERENCES public.medico(id_medico) ON DELETE CASCADE;


--
-- TOC entry 4984 (class 2606 OID 58850)
-- Name: medico_especialidad medico_especialidad_id_especialidad_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico_especialidad
    ADD CONSTRAINT medico_especialidad_id_especialidad_fkey FOREIGN KEY (id_especialidad) REFERENCES public.especialidad(id_especialidad) ON DELETE CASCADE;


--
-- TOC entry 4985 (class 2606 OID 58845)
-- Name: medico_especialidad medico_especialidad_id_medico_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico_especialidad
    ADD CONSTRAINT medico_especialidad_id_medico_fkey FOREIGN KEY (id_medico) REFERENCES public.medico(id_medico) ON DELETE CASCADE;


--
-- TOC entry 4980 (class 2606 OID 58771)
-- Name: medico medico_id_persona_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico
    ADD CONSTRAINT medico_id_persona_fkey FOREIGN KEY (id_persona) REFERENCES public.persona(id_persona) ON DELETE CASCADE;


--
-- TOC entry 4981 (class 2606 OID 58766)
-- Name: medico medico_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medico
    ADD CONSTRAINT medico_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario) ON DELETE CASCADE;


--
-- TOC entry 4978 (class 2606 OID 58723)
-- Name: paciente paciente_id_persona_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paciente
    ADD CONSTRAINT paciente_id_persona_fkey FOREIGN KEY (id_persona) REFERENCES public.persona(id_persona) ON DELETE CASCADE;


--
-- TOC entry 4982 (class 2606 OID 58787)
-- Name: recepcionista recepcionista_id_usuario_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recepcionista
    ADD CONSTRAINT recepcionista_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuario(id_usuario) ON DELETE CASCADE;


--
-- TOC entry 4979 (class 2606 OID 58744)
-- Name: usuario usuario_id_persona_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.usuario
    ADD CONSTRAINT usuario_id_persona_fkey FOREIGN KEY (id_persona) REFERENCES public.persona(id_persona) ON DELETE CASCADE;


-- Completed on 2026-08-04 11:50:52

--
-- PostgreSQL database dump complete
--

