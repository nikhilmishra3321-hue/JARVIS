# Security Policy

## Reporting a vulnerability

Please do not publish API keys, access tokens, personal data, or exploit details in a public issue.

If GitHub private vulnerability reporting is enabled for this repository, use the **Report a vulnerability** option in the repository's Security tab. Otherwise, contact the repository maintainer privately through GitHub.

## Secrets

- Never commit `.env`, `.env.local`, API keys, access tokens, or private credentials.
- Store deployment secrets in the hosting provider's encrypted environment-variable settings.
- If a secret is accidentally committed, revoke or rotate it immediately. Deleting the file in a later commit does not invalidate the exposed secret.

## Updates

Dependency update pull requests should be reviewed and tested before merging.
