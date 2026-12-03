import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * The footer gains the GSTIN. No default: the line stays hidden until the real
 * number is entered. Guarded so a database already shaped by dev push takes the
 * migration cleanly.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "gst_number" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" DROP COLUMN IF EXISTS "gst_number";
  `)
}
