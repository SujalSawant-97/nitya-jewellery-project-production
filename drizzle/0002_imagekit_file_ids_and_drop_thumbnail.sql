ALTER TABLE "store_settings" ADD COLUMN "fallback_static_upi_qr_file_id" text;--> statement-breakpoint
ALTER TABLE "product_images" ADD COLUMN "public_object_file_id" text;--> statement-breakpoint
ALTER TABLE "hero_section_reels" ADD COLUMN "public_video_file_id" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "review_photo_file_id" text;--> statement-breakpoint
ALTER TABLE "hero_section_reels" DROP COLUMN "thumbnail_object_key";
