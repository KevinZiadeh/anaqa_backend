CREATE EXTENSION IF NOT EXISTS cube;
CREATE EXTENSION IF NOT EXISTS earthdistance;

CREATE INDEX store_earth_idx
ON "Store"
USING GIST (
  ll_to_earth(latitude, longitude)
);
