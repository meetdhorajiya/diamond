/**
 * Tebha - interactive admin creator.
 *
 * Prompts for email, name, role and password on the terminal, then upserts an
 * entry into the `admin_users` collection with a bcrypt-hashed password. Unlike
 * `scripts/seed.ts` (which creates a fixed demo admin), this lets you create a
 * real admin with credentials you choose. Re-running with an existing email
 * updates that admin's name, role and password.
 *
 * Run with:  npm run create-admin   (i.e. `tsx scripts/create-admin.ts`)
 *
 * `dotenv/config` is imported FIRST so process.env is populated before any module
 * (e.g. @/lib/env, @/lib/mongodb) reads it at load time.
 */
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Writable } from "node:stream";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import { AdminUserModel } from "@/models";
import { emailSchema } from "@/lib/validations";

if (!process.env.MONGODB_URI || process.env.MONGODB_URI.trim().length === 0) {
  console.error(
    "\n✖ Missing MONGODB_URI.\n" +
      "  Set MONGODB_URI in your .env file (your MongoDB Atlas connection string).\n" +
      "  Copy .env.example to .env and fill in real values, then re-run `npm run create-admin`.\n",
  );
  process.exit(1);
}

const rl = createInterface({ input: stdin, output: stdout });

/** Prompt until the answer, trimmed, is non-empty. */
async function required(question: string): Promise<string> {
  for (;;) {
    const answer = (await rl.question(question)).trim();
    if (answer.length > 0) return answer;
    console.log("  ! This field is required.");
  }
}

/**
 * Prompt for a password without echoing the typed characters. We swap the
 * readline output for a muted writable while the answer is being typed.
 */
async function askPassword(question: string): Promise<string> {
  let muted = false;
  const mutedOutput = new Writable({
    write(chunk, encoding, callback) {
      // Let the prompt itself through; swallow the echoed keystrokes.
      if (!muted) stdout.write(chunk, encoding);
      callback();
    },
  });

  const secret = createInterface({ input: stdin, output: mutedOutput, terminal: true });
  stdout.write(question);
  muted = true;
  try {
    const answer = await secret.question("");
    stdout.write("\n");
    return answer;
  } finally {
    secret.close();
  }
}

async function createAdmin(): Promise<void> {
  console.log(`\nTebha - create admin\n`);

  const emailRaw = await required("Email: ");
  const emailParsed = emailSchema.safeParse(emailRaw);
  if (!emailParsed.success) {
    console.error(`\n✖ ${emailParsed.error.issues[0]?.message ?? "Invalid email"}.\n`);
    rl.close();
    process.exit(1);
  }
  const email = emailParsed.data;

  const name = await required("Name: ");

  let role: "admin" | "manager" = "admin";
  const roleRaw = (await rl.question("Role (admin/manager) [admin]: ")).trim().toLowerCase();
  if (roleRaw === "manager" || roleRaw === "admin") {
    role = roleRaw;
  } else if (roleRaw.length > 0) {
    console.error(`\n✖ Role must be "admin" or "manager".\n`);
    rl.close();
    process.exit(1);
  }

  const password = await askPassword("Password (min 6 chars): ");
  if (password.length < 6) {
    console.error("\n✖ Password must be at least 6 characters.\n");
    rl.close();
    process.exit(1);
  }
  const confirm = await askPassword("Confirm password: ");
  if (password !== confirm) {
    console.error("\n✖ Passwords do not match.\n");
    rl.close();
    process.exit(1);
  }

  rl.close();

  await dbConnect();
  const passwordHash = await bcrypt.hash(password, 10);

  const existing = await AdminUserModel.findOne({ email }).lean();
  await AdminUserModel.updateOne(
    { email },
    { $set: { email, name, role, passwordHash } },
    { upsert: true },
  );

  console.log(
    `\n✔ Admin ${existing ? "updated" : "created"}: ${email} (${role}).\n`,
  );
  process.exit(0);
}

createAdmin().catch((err) => {
  rl.close();
  console.error("\n✖ Create admin failed:", (err as Error).message);
  process.exit(1);
});
