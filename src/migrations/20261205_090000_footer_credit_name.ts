import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * The footer credit is renamed to AYN MEDIA. Only a row still holding the old default is
 * updated, so wording edited in the admin is left alone.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" ALTER COLUMN "credit" SET DEFAULT 'Powered by AYN MEDIA';
   UPDATE "footer" SET "credit" = 'Powered by AYN MEDIA' WHERE "credit" = 'Powered by AYN Tech Media';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "footer" ALTER COLUMN "credit" SET DEFAULT 'Powered by AYN Tech Media';
   UPDATE "footer" SET "credit" = 'Powered by AYN Tech Media' WHERE "credit" = 'Powered by AYN MEDIA';
  `)
}
