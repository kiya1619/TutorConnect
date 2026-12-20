from pathlib import Path
import secrets

root = Path(__file__).resolve().parent
env = root / ".env"

if env.exists():
    raise SystemExit(
        ".env already exists. No changes made."
    )

template = (root / ".env.example").read_text(
    encoding="utf-8"
)

password = secrets.token_urlsafe(18)

content = (
    template
    .replace(
        "CHANGE_DB_PASSWORD",
        secrets.token_hex(20)
    )
    .replace(
        "CHANGE_AUTH_SECRET",
        secrets.token_urlsafe(48)
    )
    .replace(
        "CHANGE_ADMIN_PASSWORD",
        password
    )
)

env.write_text(content, encoding="utf-8")

print("Environment created successfully.")
print("Admin email: admin@example.com")
print("Admin password:", password)
print("Keep these credentials private.")
