# TutorConnect

Tutor–Parent Portal

## Current implementation

Step 1: Project foundation and tutor onboarding.

Implemented:

- Next.js App Router
- TypeScript
- Tailwind CSS
- PostgreSQL
- Prisma schema
- Credentials authentication through Auth.js
- Server-side role authorization
- Admin account seed
- Tutor registration
- Multiple education records
- Private document storage
- Admin-only document downloads
- Tutor approval and rejection
- Tutor status dashboard
- Audit records for application reviews

## Requirements

- Node.js 22 LTS or a compatible newer supported LTS
- npm
- Docker Desktop with Docker Compose
- Python 3.9+ for the optional environment generator
- An available PostgreSQL port 5432
- An available application port 3000

## First installation

If you extracted the ZIP file, first run:

    python create_env.py

If you used the main generator directly, the .env
file is already present in the generated project folder.

Check .env before creating your database.

Important configuration:

    ADMIN_NAME
    ADMIN_EMAIL
    ADMIN_PASSWORD
    ADMIN_PHONE
    DEFAULT_CURRENCY
    APP_TIMEZONE
    DATABASE_URL
    AUTH_SECRET

Keep the .env file private.

## Windows automatic setup

1. Start Docker Desktop.
2. Run setup.bat.
3. Wait for installation to finish.
4. Run start.bat.
5. Visit http://localhost:3000.

## Manual setup

Open a terminal inside the TutorConnect directory.

Start PostgreSQL:

    docker compose up -d --wait

Install dependencies:

    npm install

Generate Prisma Client:

    npx prisma generate

Create the initial migration:

    npx prisma migrate dev --name initial

Create the admin account:

    npm run db:seed

Check TypeScript:

    npm run typecheck

Start development server:

    npm run dev

Open:

    http://localhost:3000

## Administrator login

The email and password are generated or configured
in your .env file.

The default email is:

    admin@example.com

The seed script does not overwrite an existing
administrator password.

## Database browser

Run:

    npm run db:studio

Do not expose Prisma Studio to the public internet.

## Production build check

With your database running:

    npm run build

Then:

    npm start

Production deployment and hardening are not
included in Step 1.

## Testing checklist

1. Register a tutor using dummy documents.
2. Confirm that registration succeeds.
3. Sign in as that tutor.
4. Confirm that the status is pending.
5. Sign out.
6. Log in as the administrator.
7. Open the pending tutor application.
8. Download the test documents.
9. Approve the tutor.
10. Sign back in as the tutor.
11. Confirm that the status is approved.
12. Register a second tutor.
13. Reject the second tutor with a reason.
14. Confirm that the tutor sees the reason.
15. Confirm tutors cannot access /admin.
16. Confirm non-admin document requests are denied.
17. Confirm unauthenticated dashboard access redirects to login.
18. Confirm duplicate email registration is rejected.

## Document storage

Private documents are saved under:

    storage/private/

They are not stored in the public directory.

Storage implementation:

    src/lib/storage.ts

The storage interface can be implemented later
using S3 or Cloudflare R2.

Local file uploads are intentionally excluded
from Git and the generated ZIP archive.

PDF parsing and image validation are not a
substitute for malware scanning.

Use dummy files for local development.

## Financial records

PostgreSQL Decimal and Prisma Decimal types
are used for money and commission fields.

Payment processing and financial calculations
are scheduled for Step 4.

## Future build steps

Step 2:
Parent registration, children, requests,
tutor assignment and contracts.

Step 3:
Session logging and administrator approval.

Step 4:
Salary calculator, payouts, payment allocation,
parent invoices and manual collections.

Step 5:
Telegram bot and scheduled reports.

Step 6:
Ratings and weighted Top Tutors list.

Step 7:
Deployment, backups, advanced validation,
rate limiting, document security, monitoring,
privacy controls and security hardening.

## Important

This is a local development implementation.

Do not use real identity documents, real payment
records, or sensitive student information until
security review and production hardening are complete.
