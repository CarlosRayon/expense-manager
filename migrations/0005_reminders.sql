CREATE TABLE "reminders" (
	"id" uuid PRIMARY KEY NOT NULL,
	"category" text NOT NULL,
	"comment" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"is_deleted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "reminder_comment_is_valid" CHECK (char_length("reminders"."comment") between 1 and 200),
	CONSTRAINT "period_has_an_order" CHECK ("reminders"."ends_on" > "reminders"."starts_on")
);
