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

Las mismas variables (`CARLOS_EMAIL`, `CARLOS_PASSWORD`, `INES_EMAIL`,
`INES_PASSWORD` y `SESSION_SECRET`) deben existir en Vercel. Si falta alguna, nadie
puede entrar. Vercel solo las aplica a los despliegues que se hagan después.

La app instalable solo funciona con `npm run build && npm start`, no con
`npm run dev`.

La arquitectura y las comprobaciones están descritas en [CLAUDE.md](CLAUDE.md).
