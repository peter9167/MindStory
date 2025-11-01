/*
  Warnings:

  - You are about to drop the column `source_meta_cognition_id` on the `subject_contents` table. All the data in the column will be lost.
  - You are about to drop the `meta_cognitions` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."meta_cognitions" DROP CONSTRAINT "meta_cognitions_session_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."meta_cognitions" DROP CONSTRAINT "meta_cognitions_user_id_fkey";

-- DropIndex
DROP INDEX "public"."subject_contents_source_meta_cognition_id_idx";

-- AlterTable
ALTER TABLE "public"."subject_contents" DROP COLUMN "source_meta_cognition_id";

-- DropTable
DROP TABLE "public"."meta_cognitions";
