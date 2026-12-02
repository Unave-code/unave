import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Delivery areas gain an optional note that checkout shows in the order summary.
 * Guarded so a database already shaped by dev push takes the migration cleanly.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "delivery_areas" ADD COLUMN IF NOT EXISTS "checkout_note" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "delivery_areas" DROP COLUMN IF EXISTS "checkout_note";
  `)
}
