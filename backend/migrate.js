const { execFileSync } = require("child_process");
const path = require("path");
require("dotenv").config();

const server = (process.env.DB_HOST || "").replace(/\\\\/g, "\\");
const user = process.env.DB_USER;
const password = process.env.DB_PASSWORD;
const sqlFiles = [
  path.join(__dirname, "database", "schema.sql"),
  path.join(__dirname, "database", "migrations", "add_features.sql"),
  path.join(__dirname, "database", "migrations", "add_features2.sql"),
];

console.log(`Connecting to ${server}...`);

try {
  for (const sqlFile of sqlFiles) {
    console.log(`Running ${path.basename(sqlFile)}...`);
    execFileSync(
      "sqlcmd",
      ["-S", server, "-U", user, "-P", password, "-f", "65001", "-i", sqlFile, "-C", "-b"],
      { stdio: "inherit" }
    );
  }
  console.log("✅ Database updated successfully.");
} catch (err) {
  console.error("❌ Migration failed:", err.message);
  process.exit(1);
}
