import { drizzle } from "drizzle-orm/mysql2";
import { mysqlTable, int, varchar } from "drizzle-orm/mysql-core";

const testTable = mysqlTable("test_insert_check", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }),
});

const db = drizzle(process.env.DATABASE_URL);

try {
  const result = await db.insert(testTable).values({ name: "test" });
  console.log("Insert result:", JSON.stringify(result, null, 2));
  console.log("Type:", typeof result);
  console.log("Is Array:", Array.isArray(result));
  if (result && typeof result === 'object') {
    console.log("Keys:", Object.keys(result));
  }
} catch (error) {
  console.log("Error (expected if table doesn't exist):", error.message);
}
