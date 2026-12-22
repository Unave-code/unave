import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Category pages gain an icon for the "All" tile on each page, empty to start.
 * Guarded so a database already shaped by dev push takes the migration cleanly.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "category_pages" ADD COLUMN IF NOT EXISTS "ready_to_eat_all_id" integer;
   ALTER TABLE "category_pages" ADD COLUMN IF NOT EXISTS "ready_to_cook_all_id" integer;
   ALTER TABLE "category_pages" ADD COLUMN IF NOT EXISTS "fresh_from_produce_all_id" integer;

   CREATE INDEX IF NOT EXISTS "category_pages_ready_to_eat_all_idx" ON "category_pages" USING btree ("ready_to_eat_all_id");
   CREATE INDEX IF NOT EXISTS "category_pages_ready_to_cook_all_idx" ON "category_pages" USING btree ("ready_to_cook_all_id");
   CREATE INDEX IF NOT EXISTS "category_pages_fresh_from_produce_all_idx" ON "category_pages" USING btree ("fresh_from_produce_all_id");

   DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'category_pages_ready_to_eat_all_id_media_id_fk') THEN
       ALTER TABLE "category_pages" ADD CONSTRAINT "category_pages_ready_to_eat_all_id_media_id_fk"
         FOREIGN KEY ("ready_to_eat_all_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
     END IF;
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'category_pages_ready_to_cook_all_id_media_id_fk') THEN
       ALTER TABLE "category_pages" ADD CONSTRAINT "category_pages_ready_to_cook_all_id_media_id_fk"
         FOREIGN KEY ("ready_to_cook_all_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
     END IF;
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'category_pages_fresh_from_produce_all_id_media_id_fk') THEN
       ALTER TABLE "category_pages" ADD CONSTRAINT "category_pages_fresh_from_produce_all_id_media_id_fk"
         FOREIGN KEY ("fresh_from_produce_all_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
     END IF;
   END $$;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "category_pages" DROP COLUMN IF EXISTS "ready_to_eat_all_id";
   ALTER TABLE "category_pages" DROP COLUMN IF EXISTS "ready_to_cook_all_id";
   ALTER TABLE "category_pages" DROP COLUMN IF EXISTS "fresh_from_produce_all_id";
  `)
}
