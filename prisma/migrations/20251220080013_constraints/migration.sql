-- 1. DROP ALL OLD DEPENDENCIES (CRITICAL FIX FOR YOUR ERROR)
DROP TRIGGER IF EXISTS service_order_update_trigger ON "Service";
DROP TRIGGER IF EXISTS service_order_insert_trigger ON "Service";
DROP FUNCTION IF EXISTS service_reorder_on_update();
DROP FUNCTION IF EXISTS service_set_order_on_insert();

ALTER TABLE "Service" DROP CONSTRAINT IF EXISTS service_group_requires_group_order;
ALTER TABLE "Service" DROP CONSTRAINT IF EXISTS service_feature_requires_order;

-- 2. RE-APPLY STORE CONSTRAINTS
ALTER TABLE "Store"
DROP CONSTRAINT IF EXISTS name_not_empty,
DROP CONSTRAINT IF EXISTS address_not_empty,
DROP CONSTRAINT IF EXISTS phone_not_empty,
DROP CONSTRAINT IF EXISTS latitude_range,
DROP CONSTRAINT IF EXISTS longitude_range,
DROP CONSTRAINT IF EXISTS store_rating_range,
DROP CONSTRAINT IF EXISTS store_trending_score_range;

ALTER TABLE "Store"
ADD CONSTRAINT name_not_empty CHECK (length(trim(name)) > 0),
ADD CONSTRAINT address_not_empty CHECK (length(trim(address)) > 0),
ADD CONSTRAINT phone_not_empty CHECK (length(trim(phone)) > 0),
ADD CONSTRAINT latitude_range CHECK (latitude BETWEEN -90 AND 90),
ADD CONSTRAINT longitude_range CHECK (longitude BETWEEN -180 AND 180),
ADD CONSTRAINT store_rating_range CHECK ("rating" BETWEEN 0 AND 5),
ADD CONSTRAINT store_trending_score_range CHECK ("trendingScore" BETWEEN 0 AND 10);

-- 3. RE-APPLY SERVICE FEATURE CONSTRAINT
ALTER TABLE "Service"
ADD CONSTRAINT service_feature_requires_order
CHECK (
  NOT COALESCE("isFeatured", FALSE)
  OR "featureOrder" IS NOT NULL
);

-- 4. NEW AUTO-ORDERING LOGIC FOR SERVICES (Within ServiceGroup)
CREATE FUNCTION service_set_order_on_insert()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW."order" IS NULL OR NEW."order" = 0 THEN
    SELECT COALESCE(MAX("order"), 0) + 1
    INTO NEW."order"
    FROM "Service"
    WHERE "serviceGroupId" = NEW."serviceGroupId";
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER service_order_insert_trigger
BEFORE INSERT ON "Service"
FOR EACH ROW
EXECUTE FUNCTION service_set_order_on_insert();

-- 5. NEW RE-ORDERING LOGIC FOR UPDATES
-- This handles shifting numbers when a service moves between groups or changes position
CREATE FUNCTION service_reorder_on_update()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD."order" IS DISTINCT FROM NEW."order" OR OLD."serviceGroupId" IS DISTINCT FROM NEW."serviceGroupId" THEN
    -- Close gap in the OLD group
    UPDATE "Service"
    SET "order" = "order" - 1
    WHERE "serviceGroupId" = OLD."serviceGroupId"
      AND "order" > OLD."order";

    -- Make room in the NEW group
    UPDATE "Service"
    SET "order" = "order" + 1
    WHERE "serviceGroupId" = NEW."serviceGroupId"
      AND "order" >= NEW."order"
      AND id <> NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER service_order_update_trigger
BEFORE UPDATE OF "order", "serviceGroupId" ON "Service"
FOR EACH ROW
EXECUTE FUNCTION service_reorder_on_update();