CREATE TABLE "expenses" (
	"month" date NOT NULL,
	"position" integer NOT NULL,
	"person" text NOT NULL,
	"category" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"comment" text,
	CONSTRAINT "expenses_month_position_pk" PRIMARY KEY("month","position"),
	CONSTRAINT "person_is_known" CHECK ("expenses"."person" in ('carlos', 'ines')),
	CONSTRAINT "amount_is_not_zero" CHECK ("expenses"."amount_cents" <> 0)
);
--> statement-breakpoint
CREATE TABLE "monthly_accounts" (
	"month" date PRIMARY KEY NOT NULL,
	"note" text,
	"paid_from" text,
	"paid_cents" bigint,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "first_day_of_month" CHECK (extract(day from "monthly_accounts"."month") = 1),
	CONSTRAINT "payment_is_complete" CHECK (num_nulls("monthly_accounts"."paid_from", "monthly_accounts"."paid_cents", "monthly_accounts"."paid_at") in (0, 3)),
	CONSTRAINT "payment_is_positive" CHECK ("monthly_accounts"."paid_cents" > 0),
	CONSTRAINT "payer_is_known" CHECK ("monthly_accounts"."paid_from" in ('carlos', 'ines'))
);
--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_month_monthly_accounts_month_fk" FOREIGN KEY ("month") REFERENCES "public"."monthly_accounts"("month") ON DELETE cascade ON UPDATE no action;