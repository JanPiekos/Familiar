# Familiar
Familiar line

## Development profiling

React Scan is disabled by default so normal development previews avoid its rendering overhead.
To profile React renders, set `VITE_REACT_SCAN=true` in your local environment and restart the development server.
The profiler is never included in production builds.

## Trusted checkout links

The external-link guard lets the Przelewy24 checkout at `https://secure.przelewy24.pl` open directly. Add trusted HTTPS origins to [src/lib/trusted-links.ts](src/lib/trusted-links.ts) without a path, trailing slash or wildcard. Each subdomain and non-default port needs its own entry. Profile icons are configured separately and do not bypass the warning.
