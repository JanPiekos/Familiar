# Familiar
Familiar line

## Development profiling

React Scan is disabled by default so normal development previews avoid its rendering overhead.
To profile React renders, set `VITE_REACT_SCAN=true` in your local environment and restart the development server.
The profiler is never included in production builds.

## Trusted external links

Edit [src/lib/trusted-links.ts](src/lib/trusted-links.ts) to control which HTTPS links open without a warning.

- Add individual destinations to `officialLinks`, for example `telegramNews: "https://t.me/familiar_art_news"`. The full URL must match, including any query or fragment. The footer uses these same values.
- Use `trustedOrigins` only when every path on the site should open directly, as with `https://secure.przelewy24.pl`. Enter the origin without a trailing slash, path or wildcard. Each subdomain and non-default port needs its own entry.

Social icons are configured separately and do not bypass the warning.
