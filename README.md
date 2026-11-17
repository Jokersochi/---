# Virtual Food Photographer

Private AI-assisted menu parsing and food photography. The existing React/Vite workflow is preserved: paste a menu, select a photo style, generate images and share/download.

**Security change:** Gemini menu parsing and Imagen photo generation now run in **server-side API handlers only**, not in the browser. The app requires a password-protected session before paid requests.

## Local development

Requires Node.js 22+.

1. Run: npm install
2. Copy .env.example to .env.local
3. Configure these SERVER-ONLY variables in .env.local:
   - GEMINI_API_KEY: Google AI key used only by the server.
   - APP_ACCESS_PASSWORD: strong private-workspace password, at least 12 characters.
   - SESSION_SIGNING_SECRET: unpredictable independent signing secret, at least 32 characters.
4. Generate the signing secret securely using Node's crypto.randomBytes(32).toString('hex') from a local shell, or a trusted secret generator.
5. Run: npm run dev
6. Open http://127.0.0.1:3000 and sign in with your workspace password. Never enter the API key in the browser.

The Vite development server handles /api/session, /api/parse-menu and /api/generate-image locally via Node middleware. Matching Vercel Functions live under api/.

## Production deployment

Use a Node-capable host supporting server endpoints, such as Vercel (Vite + Functions). Static-only hosting or bare vite preview cannot run these endpoints.

Set GEMINI_API_KEY, APP_ACCESS_PASSWORD and SESSION_SIGNING_SECRET only in the host's private server environment. Never use a VITE_ prefix, include secrets in Vite define, or commit real values to source control.

Before exposing the app publicly:

- Serve it over HTTPS. Production sessions use HttpOnly, SameSite=Strict and Secure cookies.
- Implement a durable distributed rate limiter plus AI-provider quotas, spending caps and abuse monitoring. The built-in throttle is best-effort per server instance only; it is NOT a production-scale control.
- Verify the password and key are absent from client bundles, logs and public settings.
- Rotate/revoke any Gemini API key that might have been exposed by an earlier deployed client bundle. Removing this code path does not revoke a previously disclosed key.
- Confirm the target hosting platform supports the Node runtime and all three protected routes.

One menu request is capped at four dishes; each image-generation request produces one JPEG.

## Offline checks

Run the following without placing a real AI key in the environment:

    npm run test
    npm run typecheck
    npm run build
    npm run check:client-secrets

Optional: set GEMINI_API_KEY to a disposable test marker and rebuild, then run check:client-secrets. The check fails if the marker appears in built browser assets. Never publish a real key or use it as a test marker.

## Code layout

- services/geminiService.ts: browser fetch transport; no model SDK or API key.
- server/ai-api.mjs: server-only model calls, input validation, password-protected sessions.
- api/*.js: Vercel serverless entry points.
- vite.config.ts: safe development-only API middleware.
- server/ai-api.test.mjs: offline security and auth regression tests.

Original AI Studio reference: https://ai.studio/apps/drive/1bVdTUdPpao2zt8lkXSjuFKwTSKM1m9iN

## Release status

The source fix still requires passing tests, a deployed integration smoke test, distributed rate limiting and credential rotation verification before a production release. No paid model invocation or deployment is performed by this change.
