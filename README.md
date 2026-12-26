# Calculadora de gastos

Calcula las cuentas del mes de una pareja a partir de una nota de Google Keep.

## Desarrollo

```bash
npm install
cp .env.example .env.local # y rellena los valores
npm run db:migrate
npm run dev
```

Las mismas variables (`APP_PASSWORD` y `SESSION_SECRET`) deben existir en Vercel.
Sin ellas nadie puede entrar.

La arquitectura y las comprobaciones están descritas en [CLAUDE.md](CLAUDE.md).
