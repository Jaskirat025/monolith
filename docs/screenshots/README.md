App screens captured at 480×1000 CSS px, 2× scale.

Regenerate with the dev server running:

```bash
npm run dev
npm run screenshots
```

The script opens a fresh profile, captures `onboarding.png`, completes onboarding, loads the
optional sample content from Settings, then writes `today.png`, `tasks.png`, `habits.png` and
`notes.png`. Set `APP_URL` to capture another instance.
