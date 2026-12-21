# Cómo contribuir

¡Gracias por querer mejorar Sistema Restaurante! Es un proyecto open source (MIT) y toda ayuda suma.

## Primeros pasos

```bash
npm install
npm run dev        # http://localhost:3000
```

Completa el instalador en `/` y entra al panel en `/panel`. Usa **Cargar datos de ejemplo** para recorrerlo con pedidos, mesas y comandas.

## Antes de abrir un Pull Request

1. Crea una rama desde `main` con un nombre descriptivo (`feat/plano-multi-piso`, `fix/comanda-58mm`).
2. Verifica que todo compile y pase el linter:
   ```bash
   npx tsc --noEmit -p .
   npm run lint
   ```
3. Todo texto visible para el usuario va en `lib/panel/i18n.ts`, en **español e inglés** (`es` y `en`).
4. Respeta el lenguaje visual: fondo `cream`, texto `ink`, acento `saffron`, títulos con `font-display`, tarjetas `rounded-2xl` con `shadow-card`.
5. Los comentarios del código van en inglés; mantén los componentes pequeños y tipados (TypeScript estricto).
6. Si cambias la forma de los datos guardados, sube `PanelData.version` y agrega la migración en `migrate()` (`lib/panel/store.ts`): nunca se deben perder pedidos existentes.

## Estructura

| Carpeta | Qué contiene |
| --- | --- |
| `lib/panel/` | Tipos, configuración por tipo de negocio, store (localStorage + migraciones), mesas/sesiones (`service.ts`), plano (`floor.ts`), estaciones (`kitchen.ts`) e i18n |
| `components/panel/views/` | Módulos del panel (inicio, pedidos + KDS, delivery, ventas, tienda online, menú, equipo, configuración) |
| `components/panel/floor/` | Plano de mesas: editor drag & drop, modo servicio, cuenta de la mesa |
| `components/panel/print/` | Impresión de comandas, precuentas, boletas y tickets de delivery |
| `components/store/` | Tienda pública `/pedir` |

## Reportar errores e ideas

Abre un *issue* con pasos para reproducir, navegador y tipo de negocio elegido en el instalador. Las capturas de pantalla ayudan mucho.
