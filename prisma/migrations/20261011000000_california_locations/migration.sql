-- The marketplace now serves California. Towns typed in by users are stored as "custom" locations.
ALTER TABLE "Location" ALTER COLUMN "country" SET DEFAULT 'United States';
ALTER TABLE "Location" ADD COLUMN "custom" BOOLEAN NOT NULL DEFAULT false;

-- The old Nigerian towns stay in the table (workers or requests may point at them) but leave the pick lists.
UPDATE "Location" SET "custom" = true WHERE "country" = 'Nigeria';

INSERT INTO "Location" ("id", "country", "city", "custom") VALUES
  ('loc-ca-los-angeles', 'United States', 'Los Angeles', false),
  ('loc-ca-san-diego', 'United States', 'San Diego', false),
  ('loc-ca-san-jose', 'United States', 'San Jose', false),
  ('loc-ca-san-francisco', 'United States', 'San Francisco', false),
  ('loc-ca-fresno', 'United States', 'Fresno', false),
  ('loc-ca-sacramento', 'United States', 'Sacramento', false),
  ('loc-ca-long-beach', 'United States', 'Long Beach', false),
  ('loc-ca-oakland', 'United States', 'Oakland', false),
  ('loc-ca-bakersfield', 'United States', 'Bakersfield', false),
  ('loc-ca-anaheim', 'United States', 'Anaheim', false)
ON CONFLICT ("country", "city") DO NOTHING;
