ALTER TABLE "expenses" DROP CONSTRAINT "person_is_known";--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "payer_is_valid" CHECK ("expenses"."person" in ('carlos', 'ines', 'comun'));