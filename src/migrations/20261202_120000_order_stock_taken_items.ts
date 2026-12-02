import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Stores exactly what an order lowered (`orders.stockTakenItems`, rows of
 * { productId, sizeLabel, qty }) in place of the `stock_taken` yes/no, so
 * cancelling returns what the order took rather than a recount from today's
 * tracking or combo contents. Existing orders start empty: an order flagged
 * by the yes/no alone cannot say what it took, and the branch that wrote it
 * never shipped. Guarded so a database already shaped by dev push takes it
 * cleanly.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "stock_taken_items" jsonb;
   ALTER TABLE "orders" DROP COLUMN IF EXISTS "stock_taken";
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "stock_taken" boolean DEFAULT false;
   UPDATE "orders" SET "stock_taken" = true
     WHERE jsonb_typeof("stock_taken_items") = 'array' AND jsonb_array_length("stock_taken_items") > 0;
   ALTER TABLE "orders" DROP COLUMN IF EXISTS "stock_taken_items";
  `)
}
