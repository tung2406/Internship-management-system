# Git Workflow

## Branches

- `main` is the production branch.
- `develop` is the integration branch.
- Create `feat/<name>` and `fix/<name>` from `develop`.
- Create `hotfix/<name>` from `main` when an urgent production fix is needed.
- Use lowercase branch names with hyphens.

## Feature and Fix Workflow

1. Update local `develop` from `origin/develop`.
2. Create a feature or fix branch.
3. Commit focused changes with clear messages.
4. Fetch and integrate the latest `develop` before opening a pull request.
5. Push the working branch and open a pull request into `develop`.

## Hotfix Workflow

1. Create a hotfix branch from the latest `main`.
2. Open a pull request into `main`.
3. Bring the fix back into `develop` after it is merged.

## Commit Messages

Use Conventional Commits with a short Vietnamese description.

- `feat(scope): mô tả tính năng`
- `fix(scope): mô tả lỗi`
- `refactor(scope): mô tả thay đổi`
- `docs(scope): cập nhật tài liệu`
- `chore(scope): cập nhật cấu hình`
- `test(scope): bổ sung kiểm thử`

## Pull Requests

- Include a summary, validation results, and migration impact when applicable.
- Review the diff for secrets and unrelated changes.
- Follow the team's merge policy.

## Git Safety

- Inspect `git status` before committing or pushing.
- Do not rewrite published history or force-push without explicit authorization.
- Do not push directly to `main` without explicit authorization.
- Avoid automated signature lines in commit messages.
