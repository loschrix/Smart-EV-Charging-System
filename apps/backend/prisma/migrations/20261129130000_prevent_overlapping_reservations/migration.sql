-- btree_gist lets a GiST exclusion constraint compare the UUID with "=".
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- '[)' makes back-to-back reservations legal. Cancelled rows are outside the constraint.
ALTER TABLE "reservations"
  ADD CONSTRAINT "reservations_no_overlap"
  EXCLUDE USING gist (
    "charging_station_id" WITH =,
    tstzrange("start_time", "end_time", '[)') WITH &&
  ) WHERE ("status" = 'ACTIVE');

ALTER TABLE "reservations"
  ADD CONSTRAINT "reservations_duration_full_hours"
  CHECK (
    "end_time" - "start_time" IN (
      INTERVAL '1 hour', INTERVAL '2 hours', INTERVAL '3 hours',
      INTERVAL '4 hours', INTERVAL '5 hours', INTERVAL '6 hours'
    )
  );
