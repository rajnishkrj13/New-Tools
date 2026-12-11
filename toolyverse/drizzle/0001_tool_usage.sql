CREATE TABLE "tool_usage" (
	"day" date NOT NULL,
	"slug" text NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"uses" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "tool_usage_day_slug_pk" PRIMARY KEY("day","slug")
);
