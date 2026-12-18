ALTER TABLE "store_settings" RENAME COLUMN "fallback_static_upi_qr_r2_key" TO "fallback_static_upi_qr_key";--> statement-breakpoint
ALTER TABLE "product_images" RENAME COLUMN "r2_public_object_key" TO "public_object_key";--> statement-breakpoint
ALTER TABLE "hero_section_reels" RENAME COLUMN "r2_public_video_object_key" TO "public_video_object_key";--> statement-breakpoint
ALTER TABLE "hero_section_reels" RENAME COLUMN "r2_thumbnail_object_key" TO "thumbnail_object_key";--> statement-breakpoint
ALTER TABLE "orders" RENAME COLUMN "private_r2_screenshot_key" TO "private_screenshot_key";--> statement-breakpoint
ALTER TABLE "reviews" RENAME COLUMN "review_photo_r2_key" TO "review_photo_key";
