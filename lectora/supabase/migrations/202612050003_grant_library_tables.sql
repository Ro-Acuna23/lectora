-- Grant only the operations the signed-in client uses.
-- Row Level Security policies still restrict each operation to the owner's rows.
grant usage on schema public to authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, delete on table public.books to authenticated;
