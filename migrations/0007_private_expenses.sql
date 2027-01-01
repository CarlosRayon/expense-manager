CREATE TABLE "private_expenses" (
	"id" uuid PRIMARY KEY NOT NULL,
	"member" text NOT NULL,
	"spent_on" date NOT NULL,
	"amount_cents" bigint NOT NULL,
	"description" text NOT NULL,
	"tag" text,
	"created_at" timestamp with time zone NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "private_member_is_known" CHECK ("private_expenses"."member" in ('carlos', 'ines')),
	CONSTRAINT "private_amount_is_not_zero" CHECK ("private_expenses"."amount_cents" <> 0),
	CONSTRAINT "private_description_is_valid" CHECK (char_length("private_expenses"."description") between 1 and 200),
	CONSTRAINT "private_tag_is_valid" CHECK (char_length("private_expenses"."tag") between 1 and 30)
);
