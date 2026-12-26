# AGENTS.md

Read these before changing the repository:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): architecture and code rules.
- [docs/DECISIONS.md](docs/DECISIONS.md): accepted decisions.
- [docs/flows/checkout-flow.md](docs/flows/checkout-flow.md): checkout behavior.
- [docs/PLAN.md](docs/PLAN.md): feature order and completion criteria. Follow the next unfinished feature.

## Rules

- Never mention or use the payment-brand name in code, comments, docs, seeds, or commits. Call it **Pasarela de pagos colombiana**.
- Function, variable, constant, and enum names are English and camelCase. Comments are English.
- Backend is hexagonal. One controller file per endpoint, and that file has a single controller function. Business rules live in services. Shared cross-module services live in `shared`.
- Frontend follows the feature folders in `docs/ARCHITECTURE.md`.
- Do not create git commits. The repository owner commits, and the assistant is not a co-author.
- Client errors are friendly and include a correlation id. Technical details stay in `application_error`. Gateway URLs and keys live only in backend environment variables.
