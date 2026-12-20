# TutorConnect - Step 2

## New functionality

- Parent registration
- Parent dashboard
- Child creation and editing
- Tutor requests
- Request status tracking
- Parent assigned tutor information
- Admin parent management
- Approved tutor matching
- Tutor assignment
- Contract creation
- Tutor contract list

## Starting the website

Ensure local PostgreSQL is running.

    npm run typecheck
    npm run dev

## Parent pages

/register/parent
/parent
/parent/children
/parent/requests
/parent/requests/new
/parent/tutors

## Admin pages

/admin
/admin/parents
/admin/requests
/admin/contracts

## Tutor pages

/tutor
/tutor/contracts

## Matching rules

Subject names are compared without case sensitivity.

For example, Mathematics matches mathematics.

Home tutoring requires a matching tutor service area
against the parent's city or address.

Online requests match by subject without a location
restriction. The existing tutor schema has no separate
online availability field.

Only active and approved tutors are eligible.

## Contract rules

- One contract per request.
- Contract creation and request assignment are atomic.
- Commission defaults to the platform setting.
- Admin can customize rate and commission at assignment.
- Money is handled using Prisma Decimal.
- Hourly share previews are not paid earnings.

## Testing workflow

1. Register a tutor.
2. Approve the tutor as admin.
3. Register a parent.
4. Add a child.
5. Submit a matching tutor request.
6. Sign in as administrator.
7. Assign the tutor.
8. Verify that the contract appears.
9. Confirm the parent can see the assigned tutor.
10. Confirm the tutor can see their contract.
11. Verify a second parent cannot see the first
    parent's children, requests or contracts.

## Current limitations

Contract completion and rating are not implemented yet.

Session logging and financial settlement are later steps.

Use dummy personal information during local testing.
