begin;

-- Zonas municipales: el catálogo se carga desde Configuración con nombres
-- aprobados por la Municipalidad. Los reclamos existentes permanecen sin zona.
create table if not exists public.zonas_reclamo (
  id bigint generated always as identity primary key,
  codigo text not null unique check (btrim(codigo) <> ''),
  nombre text not null unique check (btrim(nombre) <> ''),
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.reclamos
  add column if not exists zona_id bigint references public.zonas_reclamo(id) on delete set null;

create index if not exists idx_reclamos_zona_registro
  on public.reclamos (zona_id, fecha_registro desc);

alter table public.zonas_reclamo enable row level security;
grant select, insert, update on public.zonas_reclamo to authenticated;
grant usage, select on sequence public.zonas_reclamo_id_seq to authenticated;
grant select on public.zonas_reclamo to service_role;

drop policy if exists zonas_reclamo_administrador on public.zonas_reclamo;
create policy zonas_reclamo_administrador on public.zonas_reclamo
  for all to authenticated
  using (privado.es_rol('administrador'))
  with check (privado.es_rol('administrador'));

drop trigger if exists trg_auditar on public.zonas_reclamo;
create trigger trg_auditar after insert or update or delete on public.zonas_reclamo
  for each row execute function privado.fn_auditar();

drop policy if exists auditoria_select on public.auditoria;
create policy auditoria_select on public.auditoria for select to authenticated using (
  privado.es_rol('supervisor') or (privado.es_rol('administrador') and tabla in
  ('perfiles','areas','categorias','reglas_derivacion','parametros','plantillas','feriados','zonas_reclamo'))
);

-- Envoltura atómica para mantener compatibilidad con la RPC ciudadana original.
-- La función original conserva todas sus validaciones; la zona se asigna dentro
-- de la misma transacción y solo si pertenece al catálogo activo.
create or replace function public.rpc_registrar_reclamo_con_zona(p_datos jsonb, p_zona_id bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_result jsonb;
  v_id uuid;
begin
  if p_zona_id is not null and not exists (
    select 1 from public.zonas_reclamo where id = p_zona_id and activa
  ) then
    raise exception 'La zona seleccionada ya no está disponible.' using errcode = '22023';
  end if;

  v_result := public.rpc_registrar_reclamo(p_datos);
  v_id := (v_result ->> 'id')::uuid;

  if p_zona_id is not null then
    update public.reclamos set zona_id = p_zona_id where id = v_id;
    if not found then raise exception 'No se pudo asociar la zona al reclamo.' using errcode = 'P0001'; end if;
  end if;

  return v_result;
end $$;
revoke all on function public.rpc_registrar_reclamo_con_zona(jsonb,bigint) from public, anon, authenticated;
grant execute on function public.rpc_registrar_reclamo_con_zona(jsonb,bigint) to service_role;

-- Indicadores no identificables para el tablero: reclamos pendientes y
-- distribución agregada por zona. La función no devuelve DNI, dirección ni código.
create or replace function public.rpc_indicadores_territoriales(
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
    select r.*
    from public.reclamos r
    where (p_desde is null or (r.fecha_registro at time zone 'America/Lima')::date >= p_desde)
      and (p_hasta is null or (r.fecha_registro at time zone 'America/Lima')::date <= p_hasta)
      and (p_area_id is null or r.area_id = p_area_id)
      and (p_categoria_id is null or r.categoria_id = p_categoria_id)
  ), pending as (
    select b.*
    from base b
    where b.fecha_respuesta is null
      and b.estado_codigo not in ('no_admitido','derivado_otra_entidad','archivado')
  ), zones as (
    select coalesce(z.nombre, 'Sin zona registrada') as zona, count(*)::integer as total
    from base b
    left join public.zonas_reclamo z on z.id = b.zona_id
    group by coalesce(z.nombre, 'Sin zona registrada')
  )
  select jsonb_build_object(
    'kpis', jsonb_build_object(
      'pendientes_sin_respuesta', (select count(*) from pending),
      'dias_transcurridos_promedio_pendientes',
        (select round(avg((privado.hoy() - (fecha_registro at time zone 'America/Lima')::date)::numeric), 1) from pending)
    ),
    'por_zona', coalesce((select jsonb_agg(jsonb_build_object('zona', zona, 'total', total) order by zona) from zones), '[]'::jsonb)
  ) into v_result;

  return v_result;
end $$;
revoke all on function public.rpc_indicadores_territoriales(date,date,integer,integer) from public, anon;
grant execute on function public.rpc_indicadores_territoriales(date,date,integer,integer) to authenticated;

commit;
