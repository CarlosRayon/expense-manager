# expense-manager

Cuentas mensuales de una pareja a partir de una nota de Google Keep. Next.js en
Vercel, con Neon previsto para guardar datos. La interfaz está en español.

## Arquitectura: DDD y hexagonal

El proyecto va a crecer: todo código nuevo o modificado sigue esta estructura.

```
src/modules/<contexto>/domain          entidades, reglas y puertos (interfaces)
src/modules/<contexto>/application     casos de uso; dependen solo del dominio
src/modules/<contexto>/infrastructure  adaptadores y container.ts, que los conecta
src/app, src/ui, src/proxy.ts          entrega (Next.js y React)
```

- Las dependencias apuntan hacia dentro; ESLint lo comprueba.
- `src/lib` es código anterior: se migra a `src/modules/expenses` al tocarlo.
- Todas las rutas son privadas por defecto (`src/proxy.ts`). Además, cada página,
  server action y route handler privado debe llamar a `requireSession()`.

## Comprobaciones

`npm run lint`, `npm run typecheck`, `npm test` y `npm run build`.
