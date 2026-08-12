# Security Policy

## Supported version

Security fixes are made against the latest version on the repository's default branch.

## Reporting a vulnerability

If private vulnerability reporting is available in the repository's **Security** tab, please use it. Otherwise, open an issue containing only a minimal, non-sensitive description and ask the maintainer to arrange a private follow-up.

Never include any of the following in a public report:

- API keys, access tokens, or credentials
- Journal entries, drafts, AI responses, or exported backups
- Personal information or browser-profile data

Useful reports include the affected browser and version, the relevant app version or commit, reproduction steps using synthetic data, the expected result, the actual result, and a concise impact assessment.

## Browser-only security model

AI Journal Coach is a single HTML file and has no server-side component to protect secrets. Entries and settings are stored in browser local storage. API keys use session storage by default; enabling **Remember API keys on this device** stores them in local storage. Both are accessible to the browser context and should not be treated as a secure credential vault.

Use dedicated, revocable API keys with strict spending limits. Do not remember keys on shared devices. Reflection requests send the current entry and the user-selected amount of journal history directly to the configured provider, whose security, privacy, billing, and retention terms apply.

Exported JSON backups are unencrypted and should be protected as private journal data.
