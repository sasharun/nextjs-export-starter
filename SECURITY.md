# Security Policy

## Supported Versions

Only the latest `1.x` release on the `main` branch receives security updates.

| Version | Supported |
| ------- | --------- |
| 1.x     | Yes       |

## Reporting a Vulnerability

If you discover a security vulnerability in this starter (for example, in `/api/inquiries`, input validation, header handling, or third-party dependencies), please **do not** open a public GitHub Issue.

Instead, report it privately via:

- GitHub Security Advisories: `Security` → `Advisories` → `Report a vulnerability`
- Or email the maintainer directly (`xqi@live.com`)

Please include steps to reproduce, impact assessment, and any suggested fix. We aim to acknowledge reports within 72 hours.

## Deployment Security Checklist

Before going live with this template:

- Keep `RESEND_API_KEY`, webhook URLs, and Sanity tokens strictly in server-side environment variables (never commit `.env` files).
- Configure rate limiting or Cloudflare Turnstile on `/api/inquiries` for high-traffic production deployments.
- Update `site/site.json` (`base_url`) to your HTTPS production domain.
