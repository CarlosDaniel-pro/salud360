-- Datos FICTICIOS para desarrollo y pruebas. No usar en producción.
-- Todos los usuarios comparten la clave de pruebas: Pruebas-Salud360
SET search_path = public;
INSERT INTO persona (id_persona, cedula, nombres, apellidos, telefono, estado) VALUES
 (1,'0100000001','Ada','Administradora','0900000001',true),
 (2,'0100000002','Mario','Médico Uno','0900000002',true),
 (3,'0100000003','Marta','Médica Dos','0900000003',true),
 (4,'0100000004','Rita','Recepción','0900000004',true),
 (5,'0100000005','Iván','Inactivo','0900000005',false),
 (6,'0100000006','Pablo','Paciente Uno','0900000006',true),
 (7,'0100000007','Paula','Paciente Dos','0900000007',true),
 (8,'0100000008','Pedro','Paciente Tres','0900000008',true);
INSERT INTO usuario (id_usuario, id_persona, correo_electronico, contrasena, rol_usuario) VALUES
 (1,1,'admin@prueba.local','$2b$10$B7.3Y6YcrPmX930WcNjZ3.IA.baDMOzuHMdz2UTBlwVP5Vt2bAYDK','Admin'),
 (2,2,'medico1@prueba.local','$2b$10$B7.3Y6YcrPmX930WcNjZ3.IA.baDMOzuHMdz2UTBlwVP5Vt2bAYDK','Medico'),
 (3,3,'medico2@prueba.local','$2b$10$B7.3Y6YcrPmX930WcNjZ3.IA.baDMOzuHMdz2UTBlwVP5Vt2bAYDK','Medico'),
 (4,4,'recepcion@prueba.local','$2b$10$B7.3Y6YcrPmX930WcNjZ3.IA.baDMOzuHMdz2UTBlwVP5Vt2bAYDK','Recepcionista'),
 (5,5,'inactivo@prueba.local','$2b$10$B7.3Y6YcrPmX930WcNjZ3.IA.baDMOzuHMdz2UTBlwVP5Vt2bAYDK','Recepcionista');
INSERT INTO especialidad (id_especialidad, nombre, descripcion) VALUES
 (1,'Medicina General','Atención primaria'),(2,'Pediatría','Atención de niños'),(3,'Cardiología','Corazón y vasos');
INSERT INTO medico (id_medico,id_usuario,id_persona,numero_licencia) VALUES (1,2,2,'LIC-001'),(2,3,3,'LIC-002');
INSERT INTO recepcionista (id_recepcionista,id_usuario) VALUES (1,4),(2,5);
INSERT INTO medico_especialidad VALUES (1,1),(2,2);
INSERT INTO horario_medico (id_medico,dia_semana,hora_inicio,hora_fin) VALUES (1,1,'08:00','12:00'),(2,2,'09:00','13:00');
INSERT INTO paciente (id_paciente,id_persona,fecha_nacimiento,sexo,direccion) VALUES
 (1,6,'1990-05-10','M','Dirección ficticia 1'),(2,7,'1985-03-20','F','Dirección ficticia 2'),(3,8,'2015-08-01','M','Dirección ficticia 3');
INSERT INTO cita_medica (id_paciente,id_medico,id_especialidad,fecha,hora_inicio,hora_fin,estado) VALUES
 (1,1,1,CURRENT_DATE,'09:00','09:30','Agendada'),
 (2,1,1,CURRENT_DATE+1,'10:00','10:30','Agendada'),
 (3,2,2,CURRENT_DATE,'11:00','11:30','Agendada'),
 (1,2,2,CURRENT_DATE-1,'09:00','09:30','Finalizada');
INSERT INTO historial_medico (id_paciente,id_medico,id_especialidad,estatura,peso,tipo_sangre,presion_arterial,motivo) VALUES
 (1,1,1,1.70,70,'O+','120/80','Control ficticio'),(2,2,2,1.60,60,'A+','118/76','Consulta ficticia');
INSERT INTO historial_diagnostico VALUES (1,20),(2,10);
SELECT setval(pg_get_serial_sequence(t,c),m,true) FROM (VALUES
 ('persona','id_persona',8),('usuario','id_usuario',5),('especialidad','id_especialidad',3),('medico','id_medico',2),
 ('recepcionista','id_recepcionista',2),('paciente','id_paciente',3)) v(t,c,m);
