# Gastos

Gastos compartidos de una pareja: se apuntan desde el móvil, también sin conexión,
y cada mes dice quién debe a quién.

## Desarrollo

```bash
npm install
cp .env.example .env.local # y rellena los valores
npm run db:migrate
npm run dev
```

Las mismas variables (`APP_PASSWORD` y `SESSION_SECRET`) deben existir en Vercel.
Sin ellas nadie puede entrar.

La app instalable solo funciona con `npm run build && npm start`, no con
`npm run dev`.

La arquitectura y las comprobaciones están descritas en [CLAUDE.md](CLAUDE.md).
