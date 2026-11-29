-- The Prisma pg adapter sends timestamps without an offset, so PostgreSQL reads them in the
-- session time zone. On a server that is not in UTC every reservation would be shifted.
-- A database-level setting also works behind a connection pooler.
DO $$
BEGIN
  EXECUTE format('ALTER DATABASE %I SET timezone TO ''UTC''', current_database());
END
$$;
