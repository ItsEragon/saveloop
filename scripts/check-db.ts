import { execFileSync, spawn } from "node:child_process";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import {
  appendFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync,
  unlinkSync, writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

const host = "127.0.0.1";
const windowsBin = "C:/Program Files/PostgreSQL/16/bin";
const bin = process.env.PG_BIN || (existsSync(windowsBin) ? windowsBin : "");
const admin = "test_" + randomBytes(10).toString("hex");
const password = randomBytes(32).toString("hex");
// Never inherit connection settings, service files or credentials from the shell.
const env = Object.fromEntries(Object.entries(process.env).filter(
  ([key]) => !/^(PG|DATABASE_URL|SUPABASE|NEXT_PUBLIC_|SAVELOOP_)/i.test(key),
)) as NodeJS.ProcessEnv;

function run(tool: string, args: string[], input?: string): string {
  return execFileSync(join(bin, tool), args, {
    windowsHide: true,
    encoding: "utf8",
    input,
    env: tool === "psql" ? { ...env, PGPASSWORD: password } : env,
    // A background postgres process on Windows can keep pg_ctl pipes open.
    stdio: tool === "pg_ctl" ? "ignore" : ["pipe", "pipe", "inherit"],
  }) as string;
}

async function freePort(): Promise<string> {
  const socket = createServer().listen(0, host);
  await once(socket, "listening");
  const address = socket.address();
  const port = typeof address === "string" ? Number(address) : address?.port ?? 0;
  socket.close();
  await once(socket, "close");
  return String(port);
}

const port = await freePort();
const root = realpathSync(tmpdir());
const folder = mkdtempSync(join(root, "saveloop-pg-"));
const data = join(folder, "data");
const pwfile = join(folder, "password");
const log = join(folder, "postgres.log");

function psqlArgs(db: string, tuplesOnly = false): string[] {
  const args = [
    "-X", "-w", "-q", "-v", "ON_ERROR_STOP=1",
    "-h", host, "-p", port, "-U", admin, "-d", db,
  ];
  if (tuplesOnly) args.push("-A", "-t");
  return [...args, "-f", "-"];
}

function sql(db: string, input: string): string {
  return run("psql", psqlArgs(db), input);
}

function sqlAsync(db: string, input: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const child: ChildProcessWithoutNullStreams = spawn(join(bin, "psql"), psqlArgs(db, true), {
      windowsHide: true,
      env: { ...env, PGPASSWORD: password },
      stdio: "pipe",
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => { stdout += chunk; });
    child.stderr.on("data", (chunk: string) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code: number | null) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(`psql failed (${code}): ${stderr.trim().slice(-400)}`));
    });
    child.stdin.end(input);
  });
}

async function testConcurrency() {
  const db = "first_pass";
  const user = "60000000-0000-0000-0000-000000000001";
  const challenge = "70000000-0000-0000-0000-000000000001";
  sql(db, `
    insert into auth.users (id) values ('${user}');
    insert into public.beta_admissions (user_id) values ('${user}');
    insert into public.challenges (
      id, user_id, name, template_key, template_version, currency, currency_exponent,
      timezone, start_date, end_date, minimum_amount_minor, increment_minor,
      slot_count, origin_key
    ) values (
      '${challenge}', '${user}', 'Concurrent', 'standard', 1, 'INR', 2, 'Asia/Kolkata',
      current_date - 1, current_date + 363, 100, 100, 365, 'concurrency'
    );
  `);
  const claim = `begin;
    set local role authenticated;
    set local request.jwt.claim.sub = '${user}';
  `;
  const first = sqlAsync(db, claim + `
    select (public.record_savings_entry('${challenge}', 7, 0))->>'status';
    select pg_sleep(2);
    commit;
  `);
  await new Promise((resolve) => setTimeout(resolve, 500));
  const second = sqlAsync(db, claim + `
    select (public.record_savings_entry('${challenge}', 7, 0))->>'status';
    commit;
  `);
  const [firstOut, secondOut] = await Promise.all([first, second]);
  const lines = (text: string) => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const results = [...lines(firstOut), ...lines(secondOut)];
  if (lines(firstOut).length !== 1 || lines(secondOut).length !== 1
    || !results.includes("recorded") || !results.includes("already_recorded")) {
    throw new Error("Concurrency check failed: " + JSON.stringify({ firstOut, secondOut }));
  }
  const [state, revision] = await Promise.all([
    sqlAsync(db, `
      select count(*)::text || '|' || min(slot_number)::text || '|' || min(amount_minor)::text
      from public.savings_entries where challenge_id = '${challenge}';
    `),
    sqlAsync(db, `select revision::text from public.challenges where id = '${challenge}';`),
  ]);
  if (state.trim() !== "1|7|700" || revision.trim() !== "1") {
    throw new Error(`Concurrency data mismatch: entries=${state.trim()}, revision=${revision.trim()}`);
  }
  console.log("first_pass: concurrent same-slot check passed");
}

try {
  writeFileSync(pwfile, password + "\n", { mode: 0o600, flag: "wx" });
  run("initdb", ["-D", data, "-U", admin, "--pwfile", pwfile,
    "--auth=scram-sha-256", "--encoding=UTF8", "--locale=C"]);
  unlinkSync(pwfile);
  appendFileSync(join(data, "postgresql.conf"), "\nunix_socket_directories = ''\n");
  try {
    run("pg_ctl", ["-D", data, "-l", log, "-o", `-h ${host} -p ${port}`, "-w", "start"]);
  } catch (error) {
    if (existsSync(log)) console.error(readFileSync(log, "utf8"));
    throw error;
  }

  const connected = sql("postgres", "select current_setting('data_directory') as dir \\gset\n\\echo :dir");
  if (realpathSync(connected.trim()) !== realpathSync(data)) {
    throw new Error("Unexpected PostgreSQL instance");
  }
  sql("postgres", "create role anon nologin; create role authenticated nologin;");
  const migrations = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort();
  if (!migrations.length) throw new Error("No migrations found");
  for (const db of ["first_pass", "second_pass"]) {
    sql("postgres", `create database ${db} template template0;`);
    sql(db, readFileSync("tests/db/fixture.sql", "utf8"));
    for (const file of migrations) {
      sql(db, "begin;\n" + readFileSync(join("supabase/migrations", file), "utf8") + "\ncommit;");
    }
    sql(db, "begin read only;\n" + readFileSync("tests/db/inspect-schema.sql", "utf8") + "\nrollback;");
    const report = sql(db, readFileSync("tests/db/schema.sql", "utf8"));
    sql(db, readFileSync("tests/db/rls.sql", "utf8"));
    sql(db, readFileSync("tests/db/commands.sql", "utf8"));
    sql(db, readFileSync("tests/db/reset.sql", "utf8"));
    sql(db, readFileSync("tests/db/account.sql", "utf8"));
    sql(db, readFileSync("tests/db/templates.sql", "utf8"));
    sql(db, readFileSync("tests/db/milestones.sql", "utf8"));
    sql(db, readFileSync("tests/db/archive.sql", "utf8"));
    sql(db, readFileSync("tests/db/preferences.sql", "utf8"));
    if (db === "first_pass") console.log(report.trim());
    console.log(`${db}: schema, RLS, command, reset, account, template, milestone, archive and preference checks passed`);
  }
  await testConcurrency();
} finally {
  if (existsSync(join(data, "postmaster.pid"))) {
    run("pg_ctl", ["-D", data, "-w", "-m", "fast", "stop"]);
  }
  const target = realpathSync(folder);
  if (dirname(target) !== root || target !== folder || !/^saveloop-pg-[\w-]+$/.test(basename(target))) {
    throw new Error("Unexpected temporary directory");
  }
  rmSync(target, { recursive: true, maxRetries: 3 });
}
