import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Stock tracking: a switch per product, a count per size, the size a combo row
 * uses, the low-stock threshold and an order flag for stock that ran short.
 * Guarded so a database already shaped by dev push takes it cleanly. Products
 * that already carry a hand-kept count (and no sizes) start out tracked.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "track_stock" boolean DEFAULT false;
   ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "stock_baseline" numeric;
   ALTER TABLE "products_sizes" ADD COLUMN IF NOT EXISTS "stock" numeric;
   ALTER TABLE "products_sizes" ADD COLUMN IF NOT EXISTS "stock_baseline" numeric;
   ALTER TABLE "products_components" ADD COLUMN IF NOT EXISTS "size" varchar;
   ALTER TABLE "product_page" ADD COLUMN IF NOT EXISTS "low_stock_at" numeric DEFAULT 5;
   ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "stock_short" boolean DEFAULT false;
   ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "stock_short_note" varchar;
   CREATE INDEX IF NOT EXISTS "orders_stock_short_idx" ON "orders" USING btree ("stock_short");

   UPDATE "products" SET "track_stock" = true
   WHERE "stock" IS NOT NULL
     AND "id" NOT IN (SELECT "_parent_id" FROM "products_sizes");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "orders_stock_short_idx";
   ALTER TABLE "orders" DROP COLUMN IF EXISTS "stock_short_note";
   ALTER TABLE "orders" DROP COLUMN IF EXISTS "stock_short";
   ALTER TABLE "product_page" DROP COLUMN IF EXISTS "low_stock_at";
   ALTER TABLE "products_components" DROP COLUMN IF EXISTS "size";
   ALTER TABLE "products_sizes" DROP COLUMN IF EXISTS "stock_baseline";
   ALTER TABLE "products_sizes" DROP COLUMN IF EXISTS "stock";
   ALTER TABLE "products" DROP COLUMN IF EXISTS "stock_baseline";
   ALTER TABLE "products" DROP COLUMN IF EXISTS "track_stock";
  `)
}
