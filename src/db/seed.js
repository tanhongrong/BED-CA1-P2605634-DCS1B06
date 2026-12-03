import { execSync } from "node:child_process";


import { db } from "./connections.js";
import { users, userProfiles } from "./schema.js";

// ======================================================
// Sample data
// ======================================================

// Five demo users
const demoUsers = [
  { username: "alice", email: "alice@example.com" },
  { username: "ben", email: "ben@example.com" },
  { username: "charlie", email: "charlie@example.com" },
  { username: "diana", email: "diana@example.com" },
  { username: "ethan", email: "ethan@example.com" }
];

// Five demo profiles
// Each profile corresponds to a user at the same index
// in the demoUsers array.
const demoProfiles = [
  {
    firstName: "Alice",
    lastName: "Tan",
    bio: "Enjoys web development and UI design."
  },
  {
    firstName: "Ben",
    lastName: "Lim",
    bio: "Interested in cybersecurity and networking."
  },
  {
    firstName: "Charlie",
    lastName: "Wong",
    bio: "Enjoys coding games and mobile applications."
  },
  {
    firstName: "Diana",
    lastName: "Lee",
    bio: "Interested in artificial intelligence."
  },
  {
    firstName: "Ethan",
    lastName: "Goh",
    bio: "Enjoys working with databases and APIs."
  }
];

// ======================================================
// Seeding process
// ======================================================

console.log("Creating tables from schema...");

async function seed() {
  try {
    execSync("npm run db", { stdio: "inherit" });

    await db.transaction(async (tx) => {
      const existingUsers = await tx.select({ id: users.id, email: users.email }).from(users);
      const idsByEmail = new Map(existingUsers.map((user) => [user.email, user.id]));

      for (const [index, user] of demoUsers.entries()) {
        if (idsByEmail.has(user.email)) continue;

        const [inserted] = await tx.insert(users).values(user)
          .onConflictDoNothing().returning({ id: users.id });
        if (inserted) {
          await tx.insert(userProfiles).values({
            userId: inserted.id,
            ...demoProfiles[index],
          });
        }
      }
    });

    console.log("Demo seed complete.");
      } catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  }
}

await seed();