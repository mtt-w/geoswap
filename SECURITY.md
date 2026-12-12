# Security Policy

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report them privately using GitHub Security Advisories:

- https://github.com/designmatty/geoswap/security/advisories/new

Include as much detail as possible to help reproduce and assess the issue (affected package or app, sample input or reproduction steps, and potential impact).

## Scope

GeoSwap runs entirely on the client device across the browser extension, web app, and `geoswap` npm package — there are no user accounts, server-side databases, or stored coordinate histories.

Relevant security issues include:

- Parser or bulk-conversion denial of service (e.g., catastrophic backtracking / ReDoS on untrusted coordinate inputs or uploaded files)
- Cross-site scripting (XSS) or unsafe handling of untrusted coordinate strings, filenames, or GeoJSON/CSV content
- Browser extension permission escalation or Content Security Policy (CSP) weaknesses
- Leakage of user-supplied API keys (for example, in `geoswap/geocode` requests) or coordinate query strings in logs
- Vulnerable runtime dependencies

## Supported Versions

Security fixes are applied to the latest release on `main` for the web app, browser extension, and `geoswap` npm package.
