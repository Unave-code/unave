import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * The footer gains the FSSAI licence number. The column default fills the existing
 * footer row with the placeholder. Guarded so a database already shaped by dev push
 * takes the migration cleanly.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "fssai_number" varchar DEFAULT '00000000000000';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" DROP COLUMN IF EXISTS "fssai_number";
  `)
}
