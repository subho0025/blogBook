CREATE TABLE "Comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"author_id" text,
	"parent_id" uuid,
	"reply_count" integer DEFAULT 0 NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "comments_post_id_unique" UNIQUE("post_id","id"),
	CONSTRAINT "comments_reply_count_non_negative" CHECK ("Comments"."reply_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_post_id_Posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."Posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Comments" ADD CONSTRAINT "Comments_post_id_parent_id_Comments_post_id_id_fk" FOREIGN KEY ("post_id","parent_id") REFERENCES "public"."Comments"("post_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comments_post_parent_idx" ON "Comments" USING btree ("post_id","parent_id","created_at");--> statement-breakpoint
CREATE INDEX "comments_author_idx" ON "Comments" USING btree ("author_id");