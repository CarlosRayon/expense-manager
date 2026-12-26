ALTER TABLE "expenses" DROP CONSTRAINT "expenses_month_monthly_accounts_month_fk";
--> statement-breakpoint
ALTER TABLE "expenses" DROP CONSTRAINT "expenses_month_position_pk";--> statement-breakpoint
ALTER TABLE "expenses" ALTER COLUMN "position" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "day" integer;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "revision" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "is_deleted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expense_first_day_of_month" CHECK (extract(day from "expenses"."month") = 1);--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "day_is_valid" CHECK ("expenses"."day" between 1 and 31);