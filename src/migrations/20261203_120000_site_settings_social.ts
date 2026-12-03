import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Site settings gain the kitchen's social media profiles, shown as icons in the
 * footer. All empty to start, so nothing shows until they are filled in.
 * Guarded so a database already shaped by dev push takes the migration cleanly.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "social_instagram" varchar;
   ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "social_facebook" varchar;
   ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "social_youtube" varchar;
   ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "social_x" varchar;
   ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "social_linkedin" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "social_instagram";
   ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "social_facebook";
   ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "social_youtube";
   ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "social_x";
   ALTER TABLE "site_settings" DROP COLUMN IF EXISTS "social_linkedin";
  `)
}
