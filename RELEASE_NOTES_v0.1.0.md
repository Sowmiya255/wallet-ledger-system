# v0.1.0

## Added
- Wallet APIs for add, deduct, checkout, balance, and history.
- Concurrency-safe wallet mutation using `SELECT ... FOR UPDATE`.
- Transactional wallet + ledger writes for consistency.
- Idempotency protection via `Idempotency-Key`/`transactionRef` and unique `ledger.ref_id`.
- Shared money parsing/validation helpers.
- Unit tests for amount and checkout split rules.
- SQL upgrade script for schema alignment and optional immutable-ledger triggers.

## Changed
- Auth middleware now enforces `Bearer` token format.
- Server startup requires `JWT_SECRET`.
- README expanded with setup, architecture, assumptions, and limitations.

## Notes
- For strict immutable ledger behavior, apply triggers in `sql/requirements_upgrade.sql`.
- For full double-entry, configure `SYSTEM_USER_ID` with a valid user record.
