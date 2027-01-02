"""Read-only PostgreSQL 18 export for Lyceum. Run on the owner's private machine."""
import argparse
from datetime import datetime, timezone
from getpass import getpass
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

import psycopg
from psycopg import sql
from psycopg.conninfo import conninfo_to_dict

ROOT = Path(__file__).resolve().parents[2]


def private_directory(parent):
    path = Path(parent).expanduser().resolve(strict=True)
    if path.is_relative_to(ROOT) or not path.is_dir():
        raise ValueError("Choose a private directory outside the repository.")
    if os.name == "posix" and (path.stat().st_mode & 0o077 or path.stat().st_uid != os.getuid()):
        raise ValueError("Backup directory must be owner-only.")
    return Path(tempfile.mkdtemp(prefix="lyceum-", dir=path))


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def connection(value):
    options = conninfo_to_dict(value.strip())
    if not all(options.get(k) for k in ("dbname", "user", "password", "host")):
        raise ValueError("Incomplete source URL")
    if not re.fullmatch(r"dpg-[a-z0-9-]+\.oregon-postgres\.render\.com", options["host"]):
        raise ValueError("Expected the external Oregon database hostname.")
    return {**{k: options[k] for k in ("dbname","user","password","host")},
            "port": "5432", "sslmode": "verify-full", "sslrootcert": "system", "connect_timeout": "15"}


def run(binary, args, env):
    return subprocess.run([str(binary), *args], check=True, env=env, timeout=600,
                          stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE).stdout


def export(url, bin_path, parent):
    cfg = connection(url)
    env = {key:value for key,value in os.environ.items()
           if not key.upper().startswith("PG") and "DATABASE_URL" not in key.upper()}
    suffix = ".exe" if os.name == "nt" else ""
    dump, restore = (bin_path / (name + suffix) for name in ("pg_dump","pg_restore"))
    for tool in (dump, restore):
        if b"(PostgreSQL) 18." not in run(tool, ["--version"], env):
            raise ValueError("Use the PostgreSQL 18 client pair")
    folder = private_directory(parent)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    base = folder / ("render-lyceum-" + stamp)
    archive = base.with_suffix(".dump")
    script = base.with_suffix(".pg17.sql")
    counts = base.with_suffix(".rowcounts.json")
    with psycopg.connect(**cfg) as conn:
        conn.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
        conn.execute("SET LOCAL statement_timeout = '45s'")
        conn.execute("SET LOCAL lock_timeout = '5s'")
        if conn.info.server_version // 10000 != 18:
            raise ValueError("Unexpected source version")
        rows = conn.execute("SELECT schemaname,tablename FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema') ORDER BY 1,2").fetchall()
        if any(schema!="public" or not re.fullmatch("[a-z_][a-z0-9_]*",name) for schema,name in rows):
            raise ValueError("Review other schemas before using the public-only restore")
        if not {"users","video_channels","alembic_version","video_lectures"}.issubset({r[1] for r in rows}):
            raise ValueError("Missing expected tables")
        snapshot = conn.execute("SELECT pg_export_snapshot()").fetchone()[0]
        child = dict(env, PGOPTIONS="-c default_transaction_read_only=on")
        for key,value in cfg.items():
            child["PG"+("DATABASE" if key=="dbname" else key.upper())] = value
        run(dump, ["--no-password","--format=custom","--encoding=UTF8","--no-owner","--no-privileges",
                   "--lock-wait-timeout=5s","--snapshot="+snapshot,"--file="+str(archive)],child)
        inventory = {name: conn.execute(sql.SQL("SELECT count(*) FROM public.{}").format(
            sql.Identifier(name))).fetchone()[0] for _,name in rows}
    if b" TABLE DATA public " not in run(restore, ["--list",str(archive)],env):
        raise ValueError("Invalid archive inventory")
    run(restore, ["--schema=public","--no-owner","--no-privileges","--file="+str(script),str(archive)],env)
    if not script.stat().st_size:
        raise ValueError("Empty extracted SQL")
    counts.write_text(json.dumps(inventory), encoding="utf8")
    for f in (archive,script,counts):
        sign = digest(f)
        Path(str(f)+".sha256").write_text(sign+"  "+f.name+"\n",encoding="ascii")
        if digest(f)!=sign:
            raise ValueError("File changed during export")
    (folder/"EXPORT_COMPLETE").write_text(stamp+" UTC\n",encoding="ascii")
    print(f"Archive read back. {len(inventory)} tables and {sum(inventory.values())} rows. Restore still required.")
    print(folder)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--bin",required=True,type=Path)
    parser.add_argument("--out",required=True,type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    if not sys.stdin.isatty():
        sys.exit("Use an interactive private terminal.")
    try:
        export(getpass("External Render Postgres URL (hidden): "),args.bin.resolve(strict=True),args.out)
    except Exception as exc:
        sys.exit(f"Export stopped ({type(exc).__name__}). Keep partial files private. Do not restore incomplete exports.")
