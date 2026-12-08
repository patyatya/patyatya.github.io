-- Patyatya v12: Hebrew and English rhyme sets for bouts-rimés (the site chooses rhymes in the interface language).
-- Run once in Supabase -> SQL Editor (after supabase_v9.sql). Each set: first pair (p1a, p1b), second pair (p2a, p2b).

insert into public.burime_rhymes (user_id, p1a, p1b, p2a, p2b)
select null, v.p1a, v.p1b, v.p2a, v.p2b
from (values
  -- Hebrew
  ('חתול', 'בול', 'מטבח', 'שכח'),
  ('פלאפל', 'נופל', 'ירח', 'בורח'),
  ('שוקולד', 'נולד', 'מזגן', 'גן'),
  ('לב', 'כאב', 'לילה', 'תפילה'),
  ('חלום', 'שלום', 'שמיים', 'מים'),
  ('אוטובוס', 'כוס', 'קפה', 'יפה'),
  -- English
  ('cat', 'hat', 'moon', 'spoon'),
  ('rain', 'train', 'cheese', 'sneeze'),
  ('night', 'light', 'fish', 'wish')
) as v(p1a, p1b, p2a, p2b)
where not exists (select 1 from public.burime_rhymes r where r.p1a = v.p1a and r.p2a = v.p2a);
