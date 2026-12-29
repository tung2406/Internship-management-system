# AI Agent Rules

## Scope

- Maintain the Intern Management System repository.
- Follow the user's requested scope and inspect the relevant code and configuration before editing.
- Business requirements are still being analyzed. Ask for clarification when a change depends on an undefined business rule.

## Safety

- Never commit secrets such as `.env`, private keys, or tokens.
- Preserve authorization checks where they exist.
- Do not run destructive Git or database operations without explicit authorization.

## Delivery

- Keep changes focused and follow existing architecture.
- Keep controllers responsible for HTTP handling and services responsible for application logic.
- Run available checks for affected code and report failures or blockers.
- Document changes to setup or behavior when relevant.
