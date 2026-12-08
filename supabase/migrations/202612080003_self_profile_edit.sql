begin;

-- Personal autorizado puede cambiar únicamente sus nombres y apellidos.
-- Correo, rol, área y estado continúan protegidos por Auth y administración.
create or replace function public.rpc_actualizar_mi_perfil(
  p_nombres text,
  p_apellidos text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Inicia sesión para actualizar tu perfil.' using errcode = '42501';
  end if;
  if btrim(coalesce(p_nombres, '')) = '' or btrim(coalesce(p_apellidos, '')) = ''
     or char_length(p_nombres) > 150 or char_length(p_apellidos) > 150 then
    raise exception 'Ingresa nombres y apellidos de hasta 150 caracteres.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.perfiles where id = v_uid and activo) then
    raise exception 'El perfil no está activo o no existe.' using errcode = '42501';
  end if;

  perform set_config('app.accion', 'actualizar_mi_perfil', true);
  update public.perfiles
     set nombres = btrim(p_nombres),
         apellidos = btrim(p_apellidos)
   where id = v_uid;

  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.rpc_actualizar_mi_perfil(text, text) from public, anon;
grant execute on function public.rpc_actualizar_mi_perfil(text, text) to authenticated;

commit;
