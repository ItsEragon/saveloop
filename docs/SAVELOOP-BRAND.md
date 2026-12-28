# SaveLoop Glass Loop • integration brief for Codex

Read the repository instructions and inspect the existing implementation first. Implement this branding update in the current app. Preserve the dashboard, responsive layout, theme, data, authentication, routing and unrelated assets. No new dependencies or public deployment required.

## Header and account screens

- Use /brand/saveloop/logo-on-dark.svg on the dark teal dashboard and /brand/saveloop/logo-on-light.svg on light surfaces. Both include outlined Poppins Bold lettering. Use the native aspect ratio and start around 30–32 CSS pixels high. Check narrow screens for collisions with History and Sign out. Preserve the home link and give it the accessible name SaveLoop exactly once.
- Use glass-loop.svg for an icon beside existing live text. For external SVGs prefer an image element with intrinsic dimensions or an unoptimized Next Image. If inlining multiple SVGs, prefix internal IDs per instance to avoid gradient collisions.
- Stacked versions fit centered sign-in screens. Single-color mono and symbol variants are for flat reproduction. The suffix names describe the BACKGROUND. The high-resolution transparent mark PNG is a fallback.
- Reuse a shared component where appropriate. Check for older logos in navigation, sign-in and loading states. Keep existing copy and actions.

## Browser and installed icons

Inspect both file-based metadata and programmatic icon declarations, including app or src/app, legacy public assets and any existing manifest. Use one consistent approach to prevent stale or conflicting icon tags. Review existing custom files before replacing any. Retain the supplied assets as the originals.

| Resource under /brand/saveloop/ | Use |
| --- | --- |
| favicon.svg | Scalable simplified browser icon |
| favicon.ico | Multi-resolution fallback, 16 / 32 / 48 px |
| favicon-16.png, favicon-32.png, favicon-48.png | Optional raster browser fallbacks |
| apple-touch-icon.png | Opaque 180 × 180 Apple touch icon, no baked corners |
| app-icon-192.png, app-icon-512.png | Manifest icons with purpose any |
| maskable-192.png, maskable-512.png | Full-bleed manifest icons with purpose maskable |
| app-icon.svg, apple-touch.svg, maskable.svg | Editable icon masters |

If a manifest exists, preserve its other fields and update the icons. Otherwise add a minimal manifest using the existing start URL and app name if appropriate. Avoid adding service workers or offline features. Preserve user preferences and avoid unrelated theme changes.

## Verification

Run available lint and build checks. Inspect the rendered header at desktop and phone widths, check the actual HTML icon links and manifest, confirm each referenced resource returns an image with the expected dimensions and MIME type. Report changes, trade-offs, tests run and anything requiring manual device verification. If icons remain stale, check browser icon caching and existing service worker caches before changing assets.
