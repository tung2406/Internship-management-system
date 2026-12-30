# Coding Rules

## TypeScript

- Prefer strict typing. Avoid `any` and `@ts-ignore` unless justified.
- Use named constants or enums for values with shared meaning.
- Remove temporary debugging logs before committing.

## Backend

- Use NestJS modules, controllers, and services.
- Keep HTTP handling in controllers and application logic in services.
- Use TypeORM repositories or the data source for database access.
- Use a transaction when multiple database operations must succeed or fail together.
- Use DTOs for request data and validate input at the API boundary.

## Frontend

- Use React, Vite, TanStack Router, TanStack Query, and Axios.
- Follow the existing shadcn/ui, Radix UI, and Tailwind CSS patterns.
- Use Zod for form schemas where validation is needed.
- Keep query keys consistent and invalidate affected queries after successful mutations.
- Handle API errors consistently with the existing frontend utilities.
