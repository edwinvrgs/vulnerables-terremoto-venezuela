-- ============================================================================
-- Seed de ejemplo para la feature ESTRUCTURAS (solo desarrollo / staging).
-- Pegar en el SQL Editor de Supabase DESPUÉS de aplicar `estructuras.sql`.
--
-- Datos basados en la investigación de prensa del sismo del 24-jun-2026
-- (fuentes citadas en la columna `fuente`: Efecto Cocuyo, El Pitazo, RPP,
-- El Nacional, Infobae, Pulzo, teleSUR) + 3 reportes comunitarios de ejemplo
-- para poblar las categorías servicios/réplica/necesidad.
--
-- Idempotente: inserta solo los títulos que aún no existan, así que es seguro
-- re-ejecutarlo. No borra nada. NO usar en producción con datos reales.
-- ============================================================================

INSERT INTO estructuras
  (categoria, titulo, descripcion, severidad, estado_estructura, estado, municipio, zona, direccion, lat, lng, ubicacion_aproximada, fuente)
SELECT v.categoria, v.titulo, v.descripcion, v.severidad, v.estado_estructura, v.estado, v.municipio, v.zona, v.direccion, v.lat, v.lng, v.ubicacion_aproximada, v.fuente
FROM (VALUES
  -- ---- Estructuras reales (prensa) ----------------------------------------
  ('estructural','Edificio Petunia I','Edificio de 14 pisos colapsado totalmente; al menos 17 residentes rescatados con vida y trasladados a la Clínica Ávila.',3,'colapsado','Miranda','Chacao','Los Palos Grandes','Primera Transversal de Los Palos Grandes, frente al Hotel Altamira Suites',10.4989393,-66.8476796,true,'Efecto Cocuyo'),
  ('estructural','Residencias Obelisco','Edificio de 5 pisos; reportes contradictorios entre colapso y daños severos. Se rescataron 5 personas.',3,'colapsado','Miranda','Chacao','Altamira','Av. Luis Roche, Altamira, frente a la sede de la CAF',10.4997682,-66.8483476,true,'Efecto Cocuyo'),
  ('estructural','Edificio residencial en San Bernardino','Colapso con varias personas heridas, a la espera de balance oficial (reporte extraoficial).',3,'colapsado','Distrito Capital','Libertador','San Bernardino','Sector San Bernardino (dirección no precisada)',10.5123207,-66.9021365,true,'RPP (citando a TalCual)'),
  ('estructural','Colapso de dos viviendas en Las Minas de Baruta','Colapso de dos viviendas; tres fallecidos según el alcalde de Baruta.',3,'colapsado','Miranda','Baruta','Las Minas','Sector Las Minas (dirección no precisada)',10.4493404,-66.8657595,true,'El Pitazo'),
  ('estructural','Edificio Don Pepe','Daños estructurales severos; el alcalde de Chacao recomendó desalojar a los residentes.',2,'en_riesgo','Miranda','Chacao','Los Palos Grandes','Urbanización Altamira / Los Palos Grandes',10.5030704,-66.8440212,true,'El Pitazo'),
  ('estructural','Edificio San Felipe I','Daños estructurales severos; desalojo recomendado por el alcalde de Chacao.',2,'en_riesgo','Miranda','Chacao','Los Palos Grandes','Urbanización Altamira / Los Palos Grandes',10.5031704,-66.8441212,true,'El Pitazo'),
  ('estructural','Edificio Sayonara','Daños estructurales severos; desalojo recomendado por el alcalde de Chacao.',2,'en_riesgo','Miranda','Chacao','Los Palos Grandes','Urbanización Altamira / Los Palos Grandes',10.5029704,-66.8439212,true,'El Pitazo'),
  ('estructural','Edificio Nora','Daños estructurales severos; desalojo recomendado por el alcalde de Chacao.',2,'en_riesgo','Miranda','Chacao','Los Palos Grandes','Urbanización Altamira / Los Palos Grandes',10.5032704,-66.8442212,true,'El Pitazo'),
  ('estructural','Centro Comercial Sambil Chacao','Desprendimientos y roturas reportados en locales comerciales.',2,'dano_parcial','Miranda','Chacao','Chacao','Avenida Libertador, Chacao',10.489026,-66.8542526,false,'RPP'),
  ('estructural','Sede del CUAM (Naguanagua)','Daños parciales reportados en la sede del Colegio Universitario de Administración y Mercadeo.',2,'dano_parcial','Carabobo','Naguanagua','Naguanagua','Naguanagua (dirección no precisada)',10.258136,-68.0120991,true,'Infobae'),
  ('estructural','Aeropuerto Internacional de Maiquetía','Daños graves en la infraestructura; aeropuerto cerrado tras los sismos.',2,'dano_parcial','La Guaira','Vargas','Maiquetía','Avenida La Armada, Maiquetía',10.6031622,-66.9966767,false,'Efecto Cocuyo'),
  ('via','Derrumbe sobre la carretera Panamericana (Los Salias)','Derrumbe que ocupa los dos canales de tránsito; vía cerrada según el alcalde de Los Salias.',3,NULL,'Miranda','Los Salias','San Antonio de los Altos','Carretera Panamericana, altura de Los Salias',10.3744747,-66.9492342,true,'El Pitazo'),
  ('estructural','Hotel Eduard''s (Macuto)','Hotel colapsado totalmente en la zona costera de Macuto.',3,'colapsado','La Guaira','Vargas','Macuto','Zona costera de Macuto',10.6064747,-66.8922851,true,'El Nacional'),
  ('estructural','Edificaciones colapsadas — Catia La Mar','Decenas de edificaciones desplomadas total o parcialmente; La Guaira declarada zona de desastre.',3,'colapsado','La Guaira','Vargas','Catia La Mar','Catia La Mar, Playa Grande, Caribe (sectores)',10.5992669,-67.0145106,true,'El Nacional'),
  ('estructural','Colapsos múltiples en Montalbán','Colapsos totales de viviendas con personas atrapadas; uno de los municipios más cercanos al epicentro.',3,'colapsado','Carabobo','Montalbán','Montalbán','Municipio Montalbán (cerca del epicentro)',10.2117994,-68.3248544,true,'Pulzo'),
  ('estructural','Conjunto residencial La Mar Suites (Tucacas)','Conjunto colapsado por completo; ~15 heridos y unas 15 personas en búsqueda bajo la estructura.',3,'colapsado','Falcón','Silva','Tucacas','Tucacas (dirección no precisada)',10.7933,-68.3177858,true,'teleSUR'),
  -- ---- Ampliación (2da búsqueda de prensa, 25-jun) ------------------------
  ('estructural','Torre del conjunto Bosque Lindo (Turmero)','Una torre de un conjunto residencial colapsó; varias familias atrapadas entre los escombros. Aragua, uno de los estados más golpeados.',3,'colapsado','Aragua','Santiago Mariño','Bosque Lindo','Av. Intercomunal Santiago Mariño, Turmero',10.2380,-67.4900,true,'El Siglo'),
  ('estructural','Edificios de la Escuela Naval (Catia La Mar)','Colapso de edificaciones de la Escuela Naval; severo hundimiento de los niveles inferiores.',3,'colapsado','La Guaira','Vargas','Catia La Mar','Escuela Naval, Catia La Mar',10.6003,-67.0277,true,'VPI Tv'),
  ('estructural','Edificio en construcción, sector Los Nova (San Cristóbal)','Edificio de cuatro niveles en construcción colapsó tras el doble sismo.',3,'colapsado','Táchira','San Cristóbal','Los Nova','Sector Los Nova, San Cristóbal',7.7740,-72.2200,true,'teleSUR'),
  ('estructural','Residencia Los Mangos (Maracay)','Grietas en techos y muros de la residencia tras los sismos.',2,'dano_parcial','Aragua','Girardot','Los Mangos','Urb. Los Mangos, Maracay',10.2620,-67.5950,true,'El Carabobeño'),
  ('estructural','Edificaciones en Choroní','Grietas reportadas en edificaciones de la población costera de Choroní.',2,'en_riesgo','Aragua','Girardot','Choroní','Choroní (población costera)',10.4936,-67.6147,true,'El Carabobeño'),
  ('estructural','Residencias El Trébol (desalojada)','Edificio desalojado tras daños estructurales reportados por los vecinos.',2,'evacuado','Aragua','Girardot','El Trébol','Sector El Trébol, Maracay',10.2540,-67.6010,true,'reportes comunitarios'),
  ('estructural','Bloque 5 (Caracas)','Daños por colapso parcial reportados en el Bloque 5; vecinos exhortados a mantenerse fuera ante réplicas.',2,'dano_parcial','Distrito Capital','Libertador','23 de Enero','Bloque 5, parroquia 23 de Enero',10.5085,-66.9285,true,'reportes comunitarios'),
  -- ---- Reportes comunitarios de ejemplo (otras categorías) ----------------
  ('servicios','Falla eléctrica masiva en Catia La Mar','Sin servicio eléctrico en amplios sectores tras los sismos; reportado por vecinos.',2,NULL,'La Guaira','Vargas','Catia La Mar','Sectores de Catia La Mar',10.6005,-67.0102,true,'comunidad'),
  ('necesidad','Familias sin agua en San Bernardino','Varias familias sin suministro de agua hace más de 24 horas; necesitan agua potable.',2,NULL,'Distrito Capital','Libertador','San Bernardino','Sector San Bernardino',10.5135,-66.9009,true,'comunidad'),
  ('replica','Réplica fuerte sentida en Valencia','Réplica de magnitud moderada sentida por la comunidad; sin daños nuevos reportados.',1,NULL,'Carabobo','Valencia','Centro','Centro de Valencia',10.1620,-68.0077,true,'comunidad')
) AS v(categoria, titulo, descripcion, severidad, estado_estructura, estado, municipio, zona, direccion, lat, lng, ubicacion_aproximada, fuente)
WHERE NOT EXISTS (SELECT 1 FROM estructuras e WHERE e.titulo = v.titulo);
