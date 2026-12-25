ALTER TABLE "Follows" DROP CONSTRAINT "Follows_follower_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "Follows" DROP CONSTRAINT "Follows_following_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "Follows" ADD CONSTRAINT "Follows_follower_id_Profiles_user_id_fk" FOREIGN KEY ("follower_id") REFERENCES "public"."Profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Follows" ADD CONSTRAINT "Follows_following_id_Profiles_user_id_fk" FOREIGN KEY ("following_id") REFERENCES "public"."Profiles"("user_id") ON DELETE cascade ON UPDATE no action;