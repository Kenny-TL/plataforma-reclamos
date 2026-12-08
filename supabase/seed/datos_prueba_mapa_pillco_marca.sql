-- DATOS FICTICIOS para poblar el mapa de prueba de Pillco Marca.
-- Ejecutar en Supabase SQL Editor SOLO después de aplicar las migraciones
-- 202612080001 y 202612080002. No usar estos registros como información real.
-- Inserta por la RPC normal para respetar validaciones, historial y triggers.
-- Los DNI 99999001-99999012 son sintéticos; no se agregan teléfono ni correo.
-- Es idempotente: los pares DNI + asunto + descripción existentes se omiten.

do $$
declare
  item record;
  v_categoria_id integer;
  v_datos jsonb;
  v_result jsonb;
  v_index integer := 0;
begin
  for item in
    select * from (values
      ('99999001', 'limpieza', 'Acumulación de residuos en el paradero principal de Cayhuayna', 'Paradero de Cayhuayna, Pillco Marca', -9.9585::double precision, -76.2485::double precision, 'PRUEBA: Vecinos indican que las bolsas de residuos permanecen junto al paradero desde hace varios días. Los perros rompen las bolsas y los desperdicios se dispersan por la vereda, especialmente en horas de la mañana.', 'Solicito el recojo de los residuos y una inspección para establecer una frecuencia de limpieza adecuada para este punto.'),
      ('99999002', 'alumbrado', 'Luminaria apagada en vía peatonal de Cayhuayna', 'Zona urbana de Cayhuayna, Pillco Marca', -9.9592::double precision, -76.2491::double precision, 'PRUEBA: Residentes reportan que una luminaria de la vía peatonal no enciende por las noches. El tramo queda oscuro y varias personas deben caminar por la calzada para evitar esa zona.', 'Solicito revisar la luminaria y reparar o reemplazar el equipo para recuperar la iluminación del tramo.'),
      ('99999003', 'alumbrado', 'Bache profundo que acumula agua en Cayhuayna', 'Vía local de Cayhuayna, Pillco Marca', -9.9604::double precision, -76.2473::double precision, 'PRUEBA: Después de las lluvias se forma un charco en un bache de la vía local. Los vehículos se desvían hacia el borde y el agua salpica a los peatones que esperan transporte.', 'Solicito inspeccionar la calzada y programar el relleno y la reparación del pavimento afectado.'),
      ('99999004', 'obras', 'Vereda deteriorada en ruta vecinal de Cayhuayna', 'Sector residencial de Cayhuayna, Pillco Marca', -9.9576::double precision, -76.2504::double precision, 'PRUEBA: La vereda presenta losas levantadas y desniveles que dificultan el paso de adultos mayores y personas con coche. En días de lluvia, la superficie se vuelve resbalosa.', 'Solicito evaluar el estado de la vereda y realizar una reparación que mantenga un paso peatonal continuo y seguro.'),
      ('99999005', 'alumbrado', 'Luminaria intermitente en el sector Potracancha', 'Potracancha, distrito de Pillco Marca', -9.97091::double precision, -76.25327::double precision, 'PRUEBA: Vecinos señalan que la luminaria pública se enciende y apaga durante la noche. La iluminación irregular afecta el tránsito peatonal y genera preocupación al salir de las viviendas.', 'Solicito revisar el equipo de alumbrado e identificar si la falla se debe a la luminaria o a su conexión.'),
      ('99999006', 'limpieza', 'Residuos acumulados junto a contenedores en Potracancha', 'Zona urbana de Potracancha, Pillco Marca', -9.9698::double precision, -76.2524::double precision, 'PRUEBA: Los contenedores del sector se llenan antes del siguiente recojo y algunos residuos quedan fuera. El olor se percibe desde las viviendas cercanas durante la tarde.', 'Solicito retirar los residuos acumulados y revisar si la frecuencia de vaciado de los contenedores es suficiente.'),
      ('99999007', 'obras', 'Drenaje pluvial obstruido en Potracancha', 'Vía vecinal de Potracancha, Pillco Marca', -9.9718::double precision, -76.2541::double precision, 'PRUEBA: La rejilla de drenaje está cubierta por tierra y hojas. Cuando llueve, el agua se acumula junto al borde de la vía y dificulta el paso de peatones y vehículos menores.', 'Solicito limpiar el drenaje y verificar que el agua pueda evacuar sin afectar el tránsito del sector.'),
      ('99999008', 'alumbrado', 'Baches en tramo de acceso a Yanag', 'Acceso urbano a Yanag, Pillco Marca', -9.99216::double precision, -76.24373::double precision, 'PRUEBA: El tramo presenta varios baches que se hacen menos visibles al anochecer. Mototaxis y automóviles reducen la velocidad o invaden el carril contrario para evitarlos.', 'Solicito inspeccionar el tramo y priorizar el mantenimiento de los baches que afectan la circulación.'),
      ('99999009', 'limpieza', 'Residuos dispersos en espacio de uso vecinal de Yanag', 'Zona urbana de Yanag, Pillco Marca', -9.9916::double precision, -76.2445::double precision, 'PRUEBA: En el espacio usado por los vecinos se encuentran envolturas y residuos domésticos dispersos. La acumulación aumenta después del fin de semana y no se identifica un recipiente cercano.', 'Solicito realizar una jornada de limpieza y evaluar la instalación de un recipiente en un punto apropiado.'),
      ('99999010', 'alumbrado', 'Luminaria pública fuera de servicio en Yanag', 'Vía vecinal de Yanag, distrito de Pillco Marca', -9.9931::double precision, -76.2428::double precision, 'PRUEBA: Una luminaria de la vía vecinal permanece apagada durante la noche. El tramo es utilizado por residentes que regresan a pie y tiene poca iluminación de viviendas cercanas.', 'Solicito verificar el poste y restablecer el servicio de alumbrado público.'),
      ('99999011', 'alumbrado', 'Deterioro de vía vecinal en Andabamba', 'Centro poblado Andabamba, Pillco Marca', -10.0077::double precision, -76.2432::double precision, 'PRUEBA: El afirmado de la vía presenta surcos y pérdida de material en varios puntos. El tránsito se vuelve difícil después de la lluvia y los vehículos deben pasar lentamente por los bordes.', 'Solicito inspeccionar la vía y considerar trabajos de nivelación y mantenimiento del afirmado.'),
      ('99999012', 'limpieza', 'Recolección irregular de residuos en Andabamba', 'Centro poblado Andabamba, distrito de Pillco Marca', -10.0084::double precision, -76.2441::double precision, 'PRUEBA: Los vecinos reportan que el recojo de residuos no mantiene una frecuencia regular y algunas bolsas permanecen varios días en la vía. Se solicita verificar el servicio asignado al centro poblado.', 'Solicito informar la frecuencia de recojo y programar el retiro de los residuos que permanecen en el lugar.')
    ) as casos(dni, categoria, asunto, lugar, lat, lng, descripcion, solucion)
  loop
    v_categoria_id := (
      select c.id
      from public.categorias c
      where c.activa
        and case item.categoria
          when 'limpieza' then lower(c.nombre) like '%limpieza%'
          when 'alumbrado' then lower(c.nombre) like '%alumbrado%' or lower(c.nombre) like '%vía%'
          when 'obras' then lower(c.nombre) like '%obra%' or lower(c.nombre) like '%infraestructura%'
          else false
        end
      order by c.id
      limit 1
    );

    if v_categoria_id is null then
      raise exception 'No se encontró una categoría activa para el grupo "%". Revisa el catálogo de categorías antes de ejecutar el seed.', item.categoria;
    end if;

    if exists (
      select 1 from public.reclamantes q
      join public.reclamos r on r.id = q.reclamo_id
      where q.numero_documento = item.dni
        and r.asunto = '[PRUEBA MAPA] ' || item.asunto
        and r.descripcion = item.descripcion
    ) then
      raise notice 'Ya existe el registro de prueba %; se omite.', item.dni;
      continue;
    end if;

    v_index := v_index + 1;
    v_datos := jsonb_build_object(
      'ciudadano', jsonb_build_object(
        'nombres', 'Solicitante ficticio ' || right(item.dni, 2),
        'apellido_paterno', 'Prueba',
        'apellido_materno', 'Mapa',
        'numero_documento', item.dni,
        'domicilio', 'Dato ficticio para prueba en ' || item.lugar,
        'distrito', 'Pillco Marca',
        'provincia', 'Huánuco',
        'referencia', 'Registro sintético de pruebas; no contactar.',
        'celular', null,
        'correo', null
      ),
      'reclamo', jsonb_build_object(
        'asunto', '[PRUEBA MAPA] ' || item.asunto,
        'categoria_id', v_categoria_id,
        'lugar', item.lugar,
        'fecha_hechos', (current_date - (v_index % 7 + 1))::text,
        'descripcion', item.descripcion,
        'solucion', item.solucion
      ),
      'anexos', '[]'::jsonb,
      'acepta_declaracion', true
    );

    v_result := public.rpc_registrar_reclamo_con_ubicacion(
      v_datos, null::bigint, item.lat, item.lng
    );
    raise notice 'Creado % — %', v_result ->> 'codigo', item.asunto;
  end loop;
end $$;

-- Verifica cuántos reclamos de prueba y celdas del mapa quedaron registrados.
select round(r.latitud::numeric, 2) as latitud_celda,
       round(r.longitud::numeric, 2) as longitud_celda,
       count(*) as reclamos
from public.reclamos r
where r.asunto like '[PRUEBA MAPA] %'
  and r.latitud is not null
  and r.longitud is not null
group by 1, 2
order by reclamos desc, latitud_celda, longitud_celda;
