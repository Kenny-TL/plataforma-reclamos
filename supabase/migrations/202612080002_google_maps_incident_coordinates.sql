begin;

-- Se guardan coordenadas aproximadas del lugar de los hechos, nunca la ubicación
-- del domicilio del ciudadano. La RPC las redondea a 3 decimales (~100 m).
alter table public.reclamos
  add column if not exists latitud double precision,
  add column if not exists longitud double precision;

alter table public.reclamos
  drop constraint if exists reclamos_coordenadas_validas;

alter table public.reclamos
  add constraint reclamos_coordenadas_validas check (
    (latitud is null and longitud is null)
    or (latitud is not null and longitud is not null
        and latitud between -90 and 90
        and longitud between -180 and 180)
  );

create index if not exists idx_reclamos_fecha_coordenadas
  on public.reclamos (fecha_registro desc)
  where latitud is not null and longitud is not null;

comment on column public.reclamos.subcategoria is
  'Campo legado; el formulario ya no lo captura. Se conserva para registros históricos.';
comment on column public.reclamos.latitud is
  'Latitud aproximada del lugar de los hechos, redondeada por la RPC a 3 decimales.';
comment on column public.reclamos.longitud is
  'Longitud aproximada del lugar de los hechos, redondeada por la RPC a 3 decimales.';

-- La operación original mantiene sus validaciones y la zona municipal opcional.
-- Solo service_role puede invocar esta envoltura desde la Edge Function ciudadana.
create or replace function public.rpc_registrar_reclamo_con_ubicacion(
  p_datos jsonb,
  p_zona_id bigint,
  p_latitud double precision,
  p_longitud double precision
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_result jsonb;
  v_id uuid;
begin
  if (p_latitud is null) <> (p_longitud is null) then
    raise exception 'Envía ambas coordenadas o deja ambas vacías.' using errcode = '22023';
  end if;
  if p_latitud is not null and (p_latitud not between -90 and 90 or p_longitud not between -180 and 180) then
    raise exception 'Las coordenadas no son válidas.' using errcode = '22023';
  end if;

  v_result := public.rpc_registrar_reclamo_con_zona(p_datos, p_zona_id);
  v_id := (v_result ->> 'id')::uuid;

  if p_latitud is not null then
    update public.reclamos
       set latitud = round(p_latitud::numeric, 3)::double precision,
           longitud = round(p_longitud::numeric, 3)::double precision
     where id = v_id;
    if not found then raise exception 'No se pudo asociar la ubicación al reclamo.' using errcode = 'P0001'; end if;
  end if;

  return v_result;
end $$;
revoke all on function public.rpc_registrar_reclamo_con_ubicacion(jsonb,bigint,double precision,double precision)
  from public, anon, authenticated;
grant execute on function public.rpc_registrar_reclamo_con_ubicacion(jsonb,bigint,double precision,double precision)
  to service_role;

-- Devuelve celdas agregadas con ubicación aproximada, nunca IDs, códigos o datos
-- de contacto. Se requiere un rol de supervisión para consultar el heatmap.
create or replace function public.rpc_puntos_mapa_reclamos(
  p_desde date default null,
  p_hasta date default null,
  p_area_id integer default null,
  p_categoria_id integer default null
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_result jsonb;
begin
  if not privado.es_rol('supervisor','administrador') then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  with base as (
    select r.latitud, r.longitud
    from public.reclamos r
    where (p_desde is null or (r.fecha_registro at time zone 'America/Lima')::date >= p_desde)
      and (p_hasta is null or (r.fecha_registro at time zone 'America/Lima')::date <= p_hasta)
      and (p_area_id is null or r.area_id = p_area_id)
      and (p_categoria_id is null or r.categoria_id = p_categoria_id)
  ), puntos as (
    -- Redondeo adicional en el agregado para que el tablero muestre celdas
    -- aproximadas de ~1 km y no domicilios o puntos precisos.
    select round(latitud::numeric, 2)::double precision as latitud,
           round(longitud::numeric, 2)::double precision as longitud,
           count(*)::integer as peso
    from base
    where latitud is not null and longitud is not null
    group by round(latitud::numeric, 2), round(longitud::numeric, 2)
  )
  select jsonb_build_object(
    'puntos', coalesce((select jsonb_agg(jsonb_build_object('lat', latitud, 'lng', longitud, 'weight', peso)
                             order by peso desc) from puntos), '[]'::jsonb),
    'total_con_ubicacion', (select count(*) from base where latitud is not null and longitud is not null),
    'total_sin_ubicacion', (select count(*) from base where latitud is null or longitud is null)
  ) into v_result;

  return v_result;
end $$;
revoke all on function public.rpc_puntos_mapa_reclamos(date,date,integer,integer) from public, anon, authenticated;
grant execute on function public.rpc_puntos_mapa_reclamos(date,date,integer,integer) to authenticated;

commit;
