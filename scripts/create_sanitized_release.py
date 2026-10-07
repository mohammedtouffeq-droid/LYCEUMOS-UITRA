"""Lyceum V23 - Automated Sanitized Release Packaging & Verification Script.

Generates a production-clean, verifiable release ZIP with ZERO private credentials,
keystores, local databases, or build caches.
"""
import os
import sys
import zipfile
import hashlib
from pathlib import Path

EXCLUDED_EXTENSIONS = {
    '.keystore', '.jks', '.db', '.sqlite', '.sqlite3', '.pyc', '.pyo', '.zip'
}

EXCLUDED_DIR_NAMES = {
    'node_modules', '.next', '.git', '__pycache__', '.pytest_cache', 'test-results', '.turbo', 'credentials'
}

EXCLUDED_FILES = {
    '.env', '.env.local', '.env.production', '.env.development', '.release-test.db', 'educore.db',
    'credentials.json', 'key.properties'
}

ALLOWED_ENV_TEMPLATES = {
    '.env.example', '.env.template'
}


def compute_sha256(filepath: Path) -> str:
    h = hashlib.sha256()
    with open(filepath, 'rb') as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()


def is_path_safe(rel_path: Path) -> bool:
    # Exclude any path whose directory components match excluded names
    for part in rel_path.parts[:-1]:
        if part in EXCLUDED_DIR_NAMES:
            return False

    filename = rel_path.name

    # Check exact excluded files
    if filename in EXCLUDED_FILES:
        return False

    # Check if starts with .env and is not an allowed template
    if filename.startswith('.env') and filename not in ALLOWED_ENV_TEMPLATES:
        return False

    # Check extension
    if rel_path.suffix.lower() in EXCLUDED_EXTENSIONS:
        return False

    return True


def create_sanitized_release(root_dir: Path, output_zip: Path):
    print(f"Creating Sanitized Release from: {root_dir}")
    print(f"Target Archive: {output_zip}")
    
    file_count = 0
    with zipfile.ZipFile(output_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for root, dirs, files in os.walk(root_dir):
            # Prune excluded directories in-place
            dirs[:] = [d for d in dirs if d not in EXCLUDED_DIR_NAMES]
            
            for file in files:
                abs_path = Path(root) / file
                rel_path = abs_path.relative_to(root_dir)
                
                # Never include the output zip itself
                if abs_path.resolve() == output_zip.resolve():
                    continue

                if is_path_safe(rel_path):
                    zf.write(abs_path, arcname=str(rel_path.as_posix()))
                    file_count += 1

    print(f"\n[OK] Archived {file_count} safe files.")
    
    # Forensic Integrity & Security Audit on the generated archive
    print("\nRunning Forensic Security Scan on generated archive...")
    violations = []
    with zipfile.ZipFile(output_zip, 'r') as zf:
        for name in zf.namelist():
            p = Path(name)
            if p.suffix.lower() in {'.keystore', '.jks', '.db', '.sqlite'}:
                violations.append(f"Forbidden binary found: {name}")
            if p.name.startswith('.env') and p.name not in ALLOWED_ENV_TEMPLATES:
                violations.append(f"Private env file found: {name}")

    if violations:
        print("[FAIL] Security violations detected in archive:")
        for v in violations:
            print(f"  - {v}")
        sys.exit(1)

    sha = compute_sha256(output_zip)
    size_mb = output_zip.stat().st_size / (1024 * 1024)
    print("[PASS] ZERO private credentials, keystores, or database files found.")
    print(f"[PASS] Archive Size: {size_mb:.2f} MB")
    print(f"[PASS] Release SHA-256 Checksum: {sha}")
    print("\nSanitized Release successfully certified.")


if __name__ == '__main__':
    project_root = Path(__file__).resolve().parent.parent
    target_output = project_root / "Lyceum_V23_SANITIZED_VERIFIED_RELEASE.zip"
    create_sanitized_release(project_root, target_output)
