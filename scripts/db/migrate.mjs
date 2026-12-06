import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  process.stderr.write("DATABASE_URL_UNPOOLED or DATABASE_URL is not set\n");
  process.exit(1);
}

await migrate(drizzle(neon(url)), { migrationsFolder: "drizzle" });
process.stdout.write("migrations applied\n");
