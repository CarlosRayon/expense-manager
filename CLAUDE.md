# expense-manager

Gastos compartidos de una pareja, apuntados día a día y saldados cada mes. Es una
PWA que funciona sin conexión. Next.js en Vercel y Postgres en Neon. La interfaz
está en español.

## Arquitectura: DDD y hexagonal

El proyecto va a crecer: todo código nuevo o modificado sigue esta estructura.

```
src/modules/<contexto>/domain          entidades, reglas y puertos (interfaces)
src/modules/<contexto>/application     casos de uso; dependen solo del dominio
src/modules/<contexto>/infrastructure  adaptadores y container.ts, que los conecta
src/app, src/ui, src/proxy.ts          entrega (Next.js y React)
```

- Las dependencias apuntan hacia dentro; ESLint lo comprueba.
- Un gasto lo paga una persona o la cuenta común (`PayerId`). Lo de la cuenta común
  suma en el mes, pero no se reparte ni genera deuda.
- Una etiqueta (`Tag`) pertenece a un concepto, y un gasto lleva una como mucho: así
  las de un concepto suman su total. El gasto guarda su `id`, no el nombre.
- Un recordatorio (`Reminder`) es un día o un periodo en el que toca pagar algo. No es
  un gasto: no suma en ningún sitio. Un día sin hora es un `CalendarDate`, no un `Date`.
  Los de cada año (`isYearly`) se guardan una sola vez y no se copian: las fechas que
  tocan se calculan (`currentOccurrence`).
- Los gastos privados (`src/modules/notebook`) son de una sola persona y no tienen nada
  que ver con los comunes: no cuentan en el mes, la deuda, las medias, los gráficos ni la
  exportación. No tienen concepto. Su etiqueta es el propio nombre (`tag`), no un `Tag`.
- El dinero se maneja con `Money` (céntimos enteros), nunca con decimales.
- Al leer una nota nada se descarta en silencio: lo dudoso se avisa (`issues`).
- Todas las rutas son privadas por defecto (`src/proxy.ts`). Además, cada página y
  server action privada llama a `requireSession()`, y cada route handler se
  envuelve con `privateRoute()`.
- Solo entran dos personas (`MemberId`), cada una con su email y contraseña en
  variables de entorno. Nunca van en el código: el repositorio es público. Cada una
  tiene su clave de firma, así que cambiar una cuenta cierra solo sus sesiones.
- Entrar tiene un límite de intentos (`LogInAttempts`). Comprobar una sesión no usa
  la base de datos, para que `proxy.ts` siga siendo ligero.

## Sincronización

Cada dispositivo tiene su copia (`DeviceLedger`, en IndexedDB) y una cola de
cambios. La interfaz solo lee y escribe ahí, con `useLedger()`; `SyncDevice`
envía la cola y recibe la foto completa del servidor.

- La unidad es el gasto, nunca el mes. Su `id` se crea en el dispositivo, así que
  reintentar no duplica. No añadas nada que sustituya varios gastos de golpe.
- `applyChange` decide en el servidor: un cambio sobre una revisión que el
  dispositivo no había visto es un conflicto y lo resuelve el usuario.
- Los borrados se marcan (`is_deleted`), no se eliminan. Una etiqueta borrada deja de
  ofrecerse, pero los gastos que la tienen la conservan.
- Las etiquetas van en su propia cola (`tagChanges`) y gana la última en llegar. Su
  `id` sale del primer nombre, para que dos móviles sin conexión creen la misma.
- Los recordatorios también tienen su cola (`reminderChanges`) y gana el último en
  llegar. El servidor devuelve también los borrados: así sabe el móvil que llegaron.
- Los gastos fijos (`isRecurring`) los copia al mes nuevo solo el servidor, al
  sincronizar (`missingCopies`). El `id` de la copia sale del gasto del mes
  anterior, así que nunca se repite. Los meses pasados no cambian.
- Los gastos privados se sincronizan aparte (`/api/notebook`) y gana el último en llegar. De
  quién son lo dice la sesión, nunca la petición. Cada persona tiene su libreta en el
  dispositivo (`DeviceNotebooks`): al entrar se cierra hasta que el servidor dice quién es.
  Nunca los añadas a `/api/sync`, que es igual para los dos, ni su contenido a un error.
- Pagar un mes exige conexión y que la deuda sea la que se ve en pantalla.
- Una app instalada puede ir varias versiones por detrás: `/api/*` y
  `ledgerData.ts` deben seguir entendiendo lo que enviaban las anteriores. Desde
  las páginas privadas usa route handlers, no server actions.
- Las páginas de `src/app/(private)` se guardan en el dispositivo (`src/app/sw.ts`):
  nunca deben llevar datos dentro. Lo que dependa de la fecha o del dispositivo se
  calcula en él. Una página nueva se añade también a `PAGES`, en `src/app/serwist`.
- El orden de los conceptos y los que están plegados (`CategoryLayout`) son de cada
  dispositivo: no se envían. Solo afectan a la lista del mes y a elegir concepto; la
  exportación y los gráficos van en el orden original.
- Lo que se está viendo (mes, periodo, concepto) va en la dirección. Un parámetro
  nuevo se añade también a `src/app/sw.ts`, o no se abrirá sin conexión.

## Diseño

- Colores solo mediante los tokens de `src/app/globals.css`, que ya resuelven
  claro y oscuro. Nada de `bg-white` o `text-gray-600`.
- Cada persona y la cuenta común tienen su color (`carlos`, `ines`, `comun`) en
  toda la app, gráficos incluidos. El color nunca va solo: siempre con nombre e importe escritos.
- El fondo suave de cada uno (`carlos-soft`, `ines-soft`, `comun-soft`) señala lo que ha
  pagado. Los conceptos van en gris (`heading`), para no confundirse con las personas.
- En los gráficos (`src/ui/charts`) lo que no es de nadie va en gris (`bar`) y cada
  uno se puede ver también como tabla.
- Exportar un mes (`monthCsv.ts`, `monthImage.ts`) se hace en el dispositivo, para
  que funcione sin conexión.
- Una carpeta por sección en `src/ui/<sección>`. El menú sale de `SECTIONS`
  (`src/ui/app/sections.ts`): barra inferior en el móvil (solo iconos) y cabecera en escritorio.

## Datos

- Solo se guardan hechos (gastos y pagos). Totales, medias y deudas se calculan.
- Una media solo cuenta los meses terminados y con gastos (`SpendingHistory`). Un
  concepto no se compara con un periodo en el que casi no se apuntaba.
- Esquema en `infrastructure/postgres/schema.ts`. Tras cambiarlo:
  `npm run db:generate -- --name <cambio>` y sube también `migrations/`.
- Vercel aplica las migraciones antes de cada build (`vercel-build`), así que
  deben ser compatibles con la versión que aún está publicada.

## Ramas

| Git                  | Vercel     | Neon                  |
| -------------------- | ---------- | --------------------- |
| `main`               | Production | `main` (datos reales) |
| `develop` y el resto | Preview    | `develop` (pruebas)   |

En Vercel solo son públicas `carlines2024.vercel.app` y la dirección de `develop`
(una excepción de Deployment Protection), las dos tras el acceso de la app. El
resto pide además cuenta de Vercel.

Los cambios van por pull request a `develop`, se prueban ahí y pasan a `main`.

## Comprobaciones

`npm run lint`, `npm run typecheck`, `npm test` y `npm run build`.
