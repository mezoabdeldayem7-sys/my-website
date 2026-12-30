-- ==========================================================
-- بحث الموقع — مذكرة
-- ده نفس اللي اتشغّل على السوبابيز (٣١ ديسمبر ٢٠٢٦) — محفوظ هنا للرجوع.
-- بيعمل: تطبيع عربي + جدول نص الأسئلة + تريجر بيحدّثه لوحده + دالة البحث.
-- الأسئلة المدفوعة مبتخرجش من الدالة غير لو الطالب فاتح البنك (my_access).
-- ==========================================================

create extension if not exists pg_trgm with schema extensions;

-- 1) تطبيع النص العربي: نشيل التشكيل والتطويل، ونوحّد الألف والياء والتاء المربوطة
create or replace function public.ar_norm(t text)
returns text language sql immutable as $$
  select lower(btrim(regexp_replace(
    translate(
      translate(coalesce(t,''),
        chr(1611)||chr(1612)||chr(1613)||chr(1614)||chr(1615)||chr(1616)||chr(1617)||chr(1618)||chr(1648)||chr(1600),''),
      chr(1571)||chr(1573)||chr(1570)||chr(1649)||chr(1609)||chr(1577)||chr(1572)||chr(1574),
      chr(1575)||chr(1575)||chr(1575)||chr(1575)||chr(1610)||chr(1607)||chr(1608)||chr(1610)),
    '\s+',' ','g')))
$$;

-- 2) جدول نص الأسئلة اللي بيتفرّز عليه (مفيش عليه أي صلاحية للمتصفح)
create table if not exists public.search_q (
  item_id bigint primary key references public.bank_items(id) on delete cascade,
  scope text not null, section text, pos integer, plain text not null, norm text not null);
alter table public.search_q enable row level security;
revoke all on public.search_q from anon, authenticated;
create index if not exists search_q_norm_trgm on public.search_q using gin (norm extensions.gin_trgm_ops);
create index if not exists search_q_scope_idx on public.search_q (scope);

-- 3) التريجر: أي سؤال جديد أو متعدّل أو متمسوح بيدخل/يخرج من الفهرس فورًا
--    (سكوب exams مستثنى لأنه بيخلط أسئلة كل المواد في جدول واحد)
create or replace function public.search_q_sync()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_plain text;
begin
  if tg_op = 'DELETE' then delete from public.search_q where item_id = old.id; return old; end if;
  if new.scope = 'exams' then delete from public.search_q where item_id = new.id; return new; end if;
  v_plain := btrim(regexp_replace(regexp_replace(coalesce(new.html,''), '<[^>]*>',' ','g'), '\s+',' ','g'));
  insert into public.search_q (item_id, scope, section, pos, plain, norm)
  values (new.id, new.scope, new.section, new.pos, v_plain, public.ar_norm(v_plain))
  on conflict (item_id) do update set scope=excluded.scope, section=excluded.section, pos=excluded.pos, plain=excluded.plain, norm=excluded.norm;
  return new;
end $$;

drop trigger if exists trg_search_q on public.bank_items;
create trigger trg_search_q after insert or delete or update of html, scope, section, pos on public.bank_items
for each row execute function public.search_q_sync();

-- 4) تعبئة أول مرة
insert into public.search_q (item_id, scope, section, pos, plain, norm)
select b.id, b.scope, b.section, b.pos, x.p, public.ar_norm(x.p)
from public.bank_items b
cross join lateral (select btrim(regexp_replace(regexp_replace(coalesce(b.html,''), '<[^>]*>',' ','g'), '\s+',' ','g')) as p) x
on conflict (item_id) do update set scope=excluded.scope, section=excluded.section, pos=excluded.pos, plain=excluded.plain, norm=excluded.norm;

-- 5) خريطة الشعب: 1=علمي عام 2=أدبي عام 4=علمي أزهر 8=أدبي أزهر
create or replace function public.search_scope_mask(s text)
returns integer language sql immutable as $$
  select case s
    when 'geography-question-bank' then 10
    when 'history-question-bank' then 10
    when 'statistics-question-bank' then 10
    when 'french-question-bank' then 10
    when 'english-question-bank' then 15
    when 'arabic-aam-question-bank' then 3
    when 'arabic-question-bank' then 12
    when 'adab-question-bank' then 12
    when 'nahw-question-bank' then 12
    when 'sarf-question-bank' then 12
    when 'balagha-question-bank' then 12
    when 'mutalaa-question-bank' then 12
    when 'inshaa-question-bank' then 12
    when 'nusus-appendix' then 12
    when 'quran-question-bank' then 12
    when 'tafsir-question-bank' then 12
    when 'hadith-question-bank' then 12
    when 'tawheed-question-bank' then 12
    when 'fiqh-question-bank' then 12
    when 'mirath-question-bank' then 12
    when 'english-islamic-question-bank' then 12
    when 'question-bank' then 5
    when 'exams' then 5
    when 'chemistry-question-bank' then 5
    when 'biology-question-bank' then 5
    when 'geology-question-bank' then 5
    when 'math-question-bank' then 5
    when 'math-official-exams' then 5
    when 'math-algebra-question-bank' then 5
    when 'math-geometry-question-bank' then 5
    when 'math-calculus-question-bank' then 5
    when 'math-statics-question-bank' then 5
    when 'math-dynamics-question-bank' then 5
    else 15 end
$$;

-- 6) دالة البحث: بترجّع الأسئلة المفتوحة + عدد الأسئلة المطابقة في البنوك المقفولة (من غير نص)
create or replace function public.site_search(p_q text, p_limit integer default 40)
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare
  v_phrase text; v_words text[]; v_track text; v_mask integer := 15;
  v_allowed text[]; v_rows jsonb; v_locked jsonb; v_lim integer; v_where text := 'true'; w text; v_part text;
begin
  v_phrase := regexp_replace(public.ar_norm(p_q), '[%_\\]', ' ', 'g');
  if length(v_phrase) < 2 then return jsonb_build_object('rows','[]'::jsonb,'locked','[]'::jsonb); end if;
  select array_agg(x) into v_words from (select x from unnest(string_to_array(v_phrase,' ')) x where length(x) > 1 limit 6) z;
  if v_words is null then return jsonb_build_object('rows','[]'::jsonb,'locked','[]'::jsonb); end if;

  foreach w in array v_words loop
    v_part := format('q.norm like %L', '%'||w||'%');
    if w like 'ال%' and length(w) > 4 then
      v_part := '(' || v_part || format(' or q.norm like %L', '%'||substr(w,3)||'%') || ')';
    end if;
    v_where := v_where || ' and ' || v_part;
  end loop;

  select p.track into v_track from public.profiles p where p.id = auth.uid();
  v_mask := case v_track when 'sci_general' then 1 when 'lit_general' then 2 when 'sci_azhar' then 4 when 'lit_azhar' then 8 else 15 end;

  select coalesce(array_agg(scope),'{}') into v_allowed
  from (select distinct q.scope from public.search_q q) s
  where coalesce((select b.is_paid from public.bank_settings b where b.scope = s.scope), true) = false
     or coalesce((public.my_access(s.scope))->>'active','false') = 'true';

  v_lim := least(greatest(coalesce(p_limit,40),1),60);

  execute format($q$
    select coalesce(jsonb_agg(x order by (x->>'r')::int desc, (x->>'p')::int),'[]'::jsonb)
    from (
      select jsonb_build_object('s',q.scope,'p',q.pos,'x',left(q.plain,600),
             'r',case when q.norm like %L then 1 else 0 end) as x
      from public.search_q q
      where q.scope = any($1) and (public.search_scope_mask(q.scope) & $2) <> 0 and %s
      order by case when q.norm like %L then 1 else 0 end desc, length(q.plain) asc, q.item_id asc
      limit %s
    ) s $q$, '%'||v_phrase||'%', v_where, '%'||v_phrase||'%', v_lim)
  into v_rows using v_allowed, v_mask;

  execute format($q$
    select coalesce(jsonb_agg(jsonb_build_object('s',t.scope,'c',t.c)),'[]'::jsonb)
    from (select q.scope, count(*) c from public.search_q q
          where not (q.scope = any($1)) and (public.search_scope_mask(q.scope) & $2) <> 0 and %s
          group by q.scope) t $q$, v_where)
  into v_locked using v_allowed, v_mask;

  return jsonb_build_object('rows', v_rows, 'locked', v_locked);
end $$;

revoke all on function public.site_search(text, integer) from public;
grant execute on function public.site_search(text, integer) to anon, authenticated;
