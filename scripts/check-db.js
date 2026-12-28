import { execFileSync } from "node:child_process";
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
));

function run(tool, args, input) {
  return execFileSync(join(bin, tool), args, {
    windowsHide: true, encoding: "utf8", input,
    env: tool === "psql" ? { ...env, PGPASSWORD: password } : env,
    // A background postgres process on Windows can keep pg_ctl pipes open.
    stdio: tool === "pg_ctl" ? "ignore" : ["pipe", "pipe", "inherit"],
  });
}

async function freePort() {
  const socket = createServer().listen(0, host);
  await once(socket, "listening");
  const { port } = socket.address();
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

function sql(db, input) {
  return run("psql", [
    "-X", "-w", "-q", "-v", "ON_ERROR_STOP=1",
    "-h", host, "-p", port, "-U", admin, "-d", db, "-f", "-",
  ], input);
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
  const migrations = readdirSync("supabase/migrations").filter(f => f.endsWith(".sql")).sort();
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
    if (db === "first_pass") console.log(report.trim());
    console.log(`${db}: schema and RLS checks passed`);
  }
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
