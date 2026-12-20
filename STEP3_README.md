# TutorConnect - Step 3

## Features

- Daily tutoring session submission
- Required lesson description
- Optional tutor notes
- Session approval by administrators
- Phone confirmation recording
- Session disputes
- Disputed session corrections
- Rejected session handling
- Exact financial snapshots
- Tutor earnings history
- Parent approved session history
- Audit records

## Run

    npm run typecheck
    npx tsx tests/session-money.test.ts
    npm run dev

## Tutor pages

    /tutor/log
    /tutor/logs
    /tutor/earnings
    /tutor/contracts

## Administrator pages

    /admin/sessions
    /admin/sessions?status=SUBMITTED
    /admin/sessions?status=APPROVED
    /admin/sessions?status=DISPUTED
    /admin/sessions?status=REJECTED

## Parent pages

    /parent/sessions

## Financial calculation

Approved session charge:

    hours * hourly rate

Commission:

    rounded charge * commission percentage / 100

Tutor amount:

    rounded charge - rounded commission

Amounts use Decimal arithmetic with two decimal
places and half-up rounding.

Only approved sessions receive:

- rateSnapshot
- commissionSnapshot
- billedAmount
- tutorAmount
- adminAmount
- approvedAt

Future contract changes do not alter recorded amounts.

## Session status transitions

SUBMITTED -> APPROVED
SUBMITTED -> DISPUTED
DISPUTED -> SUBMITTED after correction
DISPUTED -> REJECTED

Approved and rejected records cannot be edited
through these actions.

## Authorization

Tutors can submit sessions only for their own
eligible active contracts.

Parents see only approved logs associated with
their own family.

Parent views exclude internal notes, tutor earnings,
administrator commission and review notes.

Administrators conduct session approvals.

## Important

Earnings are distinct from actual payouts.
Approved charges are distinct from collected money.

Salary payments, parent payments, invoicing and
collection-based payout eligibility belong to Step 4.

The phone confirmation checkbox records an
administrator declaration. It does not make a call
or independently verify a phone conversation.

Use dummy information during local testing.
