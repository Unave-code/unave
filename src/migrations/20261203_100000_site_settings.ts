import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * The kitchen's contact details move from the footer global to their own
 * Website → Site settings global. The values the footer holds today are copied
 * across before the footer columns go, so nothing has to be typed in again.
 * Guarded so a database already shaped by dev push takes the migration cleanly.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "site_settings" (
     "id" serial PRIMARY KEY NOT NULL,
     "contact_phone" varchar,
     "contact_email" varchar,
     "contact_whatsapp" varchar,
     "contact_address" varchar,
     "updated_at" timestamp(3) with time zone,
     "created_at" timestamp(3) with time zone
   );

   DO $$ BEGIN
     IF EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'footer' AND column_name = 'contact_phone'
     ) AND NOT EXISTS (SELECT 1 FROM "site_settings") THEN
       INSERT INTO "site_settings"
         ("contact_phone", "contact_email", "contact_whatsapp", "contact_address", "updated_at", "created_at")
       SELECT "contact_phone", "contact_email", "contact_whatsapp", "contact_address", now(), now()
       FROM "footer" ORDER BY "id" LIMIT 1;
     END IF;
   END $$;

   ALTER TABLE "footer" DROP COLUMN IF EXISTS "contact_phone";
   ALTER TABLE "footer" DROP COLUMN IF EXISTS "contact_email";
   ALTER TABLE "footer" DROP COLUMN IF EXISTS "contact_whatsapp";
   ALTER TABLE "footer" DROP COLUMN IF EXISTS "contact_address";
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "contact_phone" varchar;
   ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "contact_email" varchar;
   ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "contact_whatsapp" varchar;
   ALTER TABLE "footer" ADD COLUMN IF NOT EXISTS "contact_address" varchar;

   UPDATE "footer" SET
     "contact_phone" = s."contact_phone",
     "contact_email" = s."contact_email",
     "contact_whatsapp" = s."contact_whatsapp",
     "contact_address" = s."contact_address"
   FROM (SELECT * FROM "site_settings" ORDER BY "id" LIMIT 1) AS s;

   DROP TABLE IF EXISTS "site_settings";
  `)
}
