# expense-manager

Cuentas mensuales de una pareja a partir de una nota de Google Keep. Next.js en
Vercel y Postgres en Neon. La interfaz está en español.

## Arquitectura: DDD y hexagonal

El proyecto va a crecer: todo código nuevo o modificado sigue esta estructura.

```
src/modules/<contexto>/domain          entidades, reglas y puertos (interfaces)
src/modules/<contexto>/application     casos de uso; dependen solo del dominio
src/modules/<contexto>/infrastructure  adaptadores y container.ts, que los conecta
src/app, src/ui, src/proxy.ts          entrega (Next.js y React)
```

- Las dependencias apuntan hacia dentro; ESLint lo comprueba.
- El dinero se maneja con `Money` (céntimos enteros), nunca con decimales.
- Al leer una nota nada se descarta en silencio: lo dudoso se avisa (`issues`).
- Todas las rutas son privadas por defecto (`src/proxy.ts`). Además, cada página,
  server action y route handler privado debe llamar a `requireSession()`.

## Diseño

- Colores solo mediante los tokens de `src/app/globals.css`, que ya resuelven
  claro y oscuro. Nada de `bg-white` o `text-gray-600`.
- Cada persona tiene su color (`carlos`, `ines`) en toda la app, gráficos
  incluidos. El color nunca va solo: siempre con nombre e importe escritos.
- Una carpeta por sección en `src/ui/<sección>`; `AppHeader` es común.

## Datos

- Solo se guardan hechos (gastos, nota, pagos). Totales, medias y deudas se calculan.
- Esquema en `infrastructure/postgres/schema.ts`. Tras cambiarlo:
  `npm run db:generate -- --name <cambio>` y sube también `migrations/`.
- Vercel aplica las migraciones antes de cada build (`vercel-build`), así que
  deben ser compatibles con la versión que aún está publicada.

## Ramas

| Git                  | Vercel     | Neon                  |
| -------------------- | ---------- | --------------------- |
| `main`               | Production | `main` (datos reales) |
| `develop` y el resto | Preview    | `develop` (pruebas)   |

Los cambios van por pull request a `develop`, se prueban ahí y pasan a `main`.

## Comprobaciones

`npm run lint`, `npm run typecheck`, `npm test` y `npm run build`.
