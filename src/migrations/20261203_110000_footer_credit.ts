import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * The footer gains a credit line under the copyright, linking to
 * AYN Tech Media. The column defaults fill the existing footer row. Guarded so a database
 * already shaped by dev push takes the migration cleanly.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "credit" varchar DEFAULT 'Powered by AYN Tech Media';
   ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "credit_url" varchar DEFAULT 'https://www.ayntechmedia.com/';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" DROP COLUMN IF EXISTS "credit";
   ALTER TABLE "footer" DROP COLUMN IF EXISTS "credit_url";
  `)
}
