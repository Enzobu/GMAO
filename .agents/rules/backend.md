# Backend rules

The API is Symfony 7 + API Platform 4 + Doctrine (`api/`).

## General

- Respect the existing backend architecture and conventions.
- Keep controllers thin; business rules live in services and in API Platform state processors.
- Do not introduce a new architecture without explicit approval.
- Keep public API contracts stable unless a breaking change is explicitly requested, and mention any change (see `api-contracts.md`).

## API

- Resources are exposed through API Platform on the entities, with serialization groups (`<resource>:read` / `<resource>:write`). Follow that pattern; do not add DTOs unless the logic cannot fit in a processor or a group.
- Check the group and the security expression of every operation before exposing a field or an operation.
- Never expose sensitive data (password hashes, tokens) in responses.
- Invalid or duplicate input must answer **422** with the violations, never 500: put the constraints on the entities (`Assert`, `UniqueEntity`).
- Return clear and consistent error responses; never leak stack traces or internal details.
- Keep authentication, role and ownership checks explicit. Do not disable security checks to make something work.
- Any API change updates the Bruno and Postman collections in the same PR (see `testing/README.md`).

## Database

- Doctrine migrations are versioned: add a new one, never edit an existing one, never change the schema by hand.
- Do not silently drop data. Consider the migration impact before changing a column type, a constraint or a relation.
- Use transactions when changing several related records.
- Migrations are not run automatically at deployment: say so in the release note when a release contains one.

## Quality

- Remove debug logs and temporary code. Do not leave commented-out experiments.
- Prefer explicit names over vague names.
