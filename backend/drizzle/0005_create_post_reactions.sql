CREATE TYPE "public"."reaction" AS ENUM('like', 'dislike');--> statement-breakpoint
CREATE TABLE "Reactions" (
	"user_id" text,
	"post_id" uuid,
	"reaction" "reaction" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "Reactions_user_id_post_id_pk" PRIMARY KEY("user_id","post_id")
);
--> statement-breakpoint
ALTER TABLE "Reactions" ADD CONSTRAINT "Reactions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Reactions" ADD CONSTRAINT "Reactions_post_id_Posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."Posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "post_reaction_idx" ON "Reactions" USING btree ("post_id","reaction");