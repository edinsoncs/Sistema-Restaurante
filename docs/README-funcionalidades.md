## Funcionalidades del panel

- **Panel adaptable por tipo de negocio**: restaurante, bar, cafetería, pizzería, comida rápida, panadería, food truck y cocina oculta. Cada uno trae su menú inicial, flujo de cocina, roles y módulos priorizados.
- **Plano de mesas drag & drop**: áreas (Salón, Terraza, Barra…), mesas cuadradas, rectangulares y redondas con sillas automáticas, taburetes y ambientación (barra, paredes, puertas, ventanas, plantas, pase de cocina, horno). Mover con arrastre o flechas, redimensionar, rotar, duplicar, selección múltiple con recuadro, guías de alineación, imán a la grilla y deshacer/rehacer.
- **Servicio en mesa**: estados en tiempo real (libre, sentados, pidió, listo para servir, precuenta, mucho tiempo), sentar clientes, cuenta por asiento y por tiempo (bebidas, entradas, fondos, postres), modificadores y notas, **marchar** por tiempo, trasladar y unir mesas (también arrastrando una mesa sobre otra), precuenta dividida por asiento o en partes iguales y **cobrar y cerrar** con propina.
- **Comandas por estación 80/58 mm**: cada producto va a su estación (cocina caliente, fría, horno, barra…) y cada estación recibe su comanda; ticket expo opcional, marca de reimpresión, vista previa a tamaño real e impresión automática al marchar.
- **KDS (pantalla de cocina)**: filtro por estación, productos agrupados por tiempo y asiento, marcar producto por producto, recuperar el último marcado y semáforo de tiempos.
- **Delivery**: despacho, repartidores y ticket de bolsa con dirección, teléfono y monto a cobrar.
- **Tienda online `/pedir`**: pedidos directos sin comisión que llegan al tablero y a las comandas.
- **Ventas**: KPIs, ventas por hora/día, canal, tipo de entrega, más vendidos y exportación CSV.
- **Equipo y permisos**: personas, roles y permisos por módulo, con el selector «Ver como».

### Impresión

El panel imprime desde el navegador con hojas de estilo propias (`@page { size: 80mm auto; margin: 0 }`) en un iframe oculto, así nunca se imprime la aplicación completa. Para impresoras térmicas instaladas como impresora del sistema:

- En el diálogo de impresión elige la impresora térmica, **márgenes: Ninguno**, **escala: 100 %** y desactiva **encabezados y pies de página**.
- Configura el ancho por estación (80 mm, 58 mm o sin impresora) en **Configuración → Impresión y estaciones**.
- Futuro: impresión directa ESC/POS sin diálogo mediante Star WebPRNT, Epson ePOS SDK o QZ Tray.

### Arquitectura de datos

- Hoy los datos del panel viven en `localStorage` (clave `sistema-restaurante-panel`) con versión de esquema y migraciones automáticas (`migrate()` en `lib/panel/store.ts`). La tienda `/pedir` y el panel se sincronizan entre pestañas con el evento `storage`.
- Próximo paso: persistencia y tiempo real con el proveedor elegido en el instalador (**Supabase** o **Firebase**), manteniendo los mismos tipos de `lib/panel/types.ts`.
