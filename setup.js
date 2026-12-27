import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (!existsSync(".env")) {
  writeFileSync(
    ".env",
    readFileSync(".env.example", "utf8").replace(
      "replace-with-random-secret",
      randomBytes(48).toString("hex"),
    ),
    { flag: "wx" },
  );
  console.log("Created .env with a new JWT secret.");
} else console.log("Keeping existing .env.");
