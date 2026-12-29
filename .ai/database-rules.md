# Database Rules

- Use MySQL with TypeORM and the mysql2 driver.
- Keep `synchronize: false` and manage schema changes with migrations.
- Keep entity changes and their migrations in the same change set.
- Use transactions when related writes must be atomic.
- Review generated migration SQL and verify applicable migrations against a local database.
- Document migration impact and rollback steps in the pull request.
- Keep database credentials in environment variables.
