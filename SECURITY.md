# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `1.0.x` (latest release) | Yes |
| Older tags | No — please upgrade to the latest release |

## Reporting a Vulnerability

If you discover a security issue in **Dokan-Save**, please **do not** open a public issue.

1. Use **GitHub Private Vulnerability Reporting**:
   https://github.com/Ronii-web/dokan-save/security/advisories/new
2. Include a clear description, steps to reproduce, and affected platform (`Android`, `Windows`, `Linux`, or `Web`).
3. We aim to acknowledge reports within **48 hours** and release a fix promptly.

## Security & Privacy Architecture

- **Offline-First Local SQLite:** All shop and warehouse records live locally on your device inside SQLite (`sql.js` backed by Electron filesystem on desktop or `IndexedDB` on web/Android).
- **Client-Side Encrypted Backups (`.dsbak`):** Before any backup leaves your device, it is compressed (`gzip`), hashed (`SHA-256`), and encrypted with **`AES-256-GCM`** using a key derived via **`PBKDF2-SHA256`** (`100,000` iterations, unique random 16-byte salt and 12-byte IV).
- **Private Cloud Storage (Optional Supabase):** Backups are uploaded to a private per-user bucket protected by strict Row-Level Security (`auth.uid()` folder isolation). Plaintext warehouse records are never stored on the server.
- **Integrity Verification Before Restore:** Every restore verifies the `SHA-256` checksum and runs `PRAGMA integrity_check` before replacing the active database.
- **Zero Secrets in Repository:** Never commit `.env` files, Supabase service keys, or recovery passphrases.

## Automated Repository Protections

- Weekly **Dependabot** security & dependency updates (`.github/dependabot.yml`)
- **CodeQL** static security scanning on `main`, pull requests, and weekly schedule
- Least-privilege `permissions` on all GitHub Actions workflows
- Protected `main` branch requiring pull requests, code-owner review, and passing CI checks
