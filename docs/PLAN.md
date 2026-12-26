# Plan de desarrollo

> Orden de ejecución del sistema. Cada feature se desarrolla de forma iterativa y queda listo para un commit del autor del repositorio.
> Reglas: [`ARCHITECTURE.md`](ARCHITECTURE.md). Decisiones: [`DECISIONS.md`](DECISIONS.md). Flujo: [`flows/checkout-flow.md`](flows/checkout-flow.md).

---

## Cómo usar este plan

1. Se ejecuta un feature a la vez, en el orden de esta lista. Un feature no empieza si depende de otro que no está terminado.
2. Dentro de cada feature, primero el backend y después el frontend que lo consume. Si el frontend puede avanzar con datos simulados, se indica.
3. Cada feature incluye sus tests. La cobertura superior al 80% se construye en cada ciclo, no al final.
4. Al cerrar un feature, el autor revisa y hace el commit. El asistente no crea commits ni figura como coautor.
5. No se implementan el webhook, la factura, el carrito multiproducto ni los logs de request hasta que el flujo obligatorio, los tests y el despliegue estén cerrados.

---

## Orden de features

| Orden | Feature | Depende de |
|---|---|---|
| F00 | Base del backend y del frontend | — |
| F01 | Modelo de datos, migraciones y seed | F00 |
| F02 | Consulta de producto y stock | F01 |
| F03 | Geografía: departamentos y ciudades | F01 |
| F04 | Cotización del checkout | F01, F02, F03 |
| F05 | Creación del checkout y reserva de stock | F04 |
| F06 | Consulta y confirmación del pago | F05 |
| F07 | Expiración de pagos | F06 |
| F08 | Página de producto | F00, F02 |
| F09 | Modal de datos del cliente y entrega | F03, F08 |
| F10 | Resumen de pago y cotización | F04, F09 |
| F11 | Widget, resultado y regreso al producto | F05, F06, F10 |
| F12 | Recuperación del progreso tras un refresh | F11 |
| F13 | Cobertura, README y contrato de la API | F07, F12 |
| F14 | Despliegue | F13 |
| F15 | Extras, solo si sobra tiempo | F14 |

F08 puede empezar en paralelo con F03 cuando F02 esté listo, porque la página de producto no necesita la geografía.

---

## F00 · Base del backend y del frontend

**Objetivo:** dejar las dos apps listas para recibir features, sin lógica de negocio todavía.

**Backend**
- Configurar variables de entorno, validación de entrada, prefijo `/api`, versionado URI con `v1` por defecto y CORS.
- Definir en `.env` la URL base, las rutas y las llaves de la pasarela, con los nombres de D-017. No versionar ese archivo.
- Dejar el esqueleto hexagonal: `modules/` y `shared/`.
- Elegir e instalar el ORM y la conexión a la base de datos.
- Dejar Postgres en Docker y un `Dockerfile` del backend, según D-018.
- Exponer `GET /api/v1/health` y `GET /api/v1/health/payment-gateway`.
- Devolver errores amigables con `correlationId`, sin detalle interno.
- Configurar Jest con umbral de cobertura del 80%.
- Quitar el controller de ejemplo cuando exista el primer endpoint real.

**Frontend**
- Instalar React Router, Redux Toolkit, MUI y Jest con React Testing Library.
- Crear las carpetas `app`, `pages`, `features`, `infrastructure` y `shared`.
- Dejar el store, el router, el tema mobile-first y el cliente HTTP.
- Leer solo variables `VITE_` desde `.env`.
- Mostrar el mensaje correspondiente si falla el health check propio o el de la pasarela.

**Listo cuando:** ambas apps arrancan, los dos health checks responden, un error de prueba no expone detalle interno, los tests base pasan y la estructura de carpetas coincide con `ARCHITECTURE.md`.

---

## F01 · Modelo de datos, migraciones y seed

**Objetivo:** persistir el modelo de D-007, D-008 y D-013.

**Backend**
- Crear las entidades: categoría, producto, stock, pasarela, configuración de pasarela, cliente, orden, detalle, pago, departamento, ciudad, `taxes`, `delivery_config`, entrega y `application_error`.
- Guardar en `application_error` las fallas y excepciones, según D-017.
- La factura queda fuera de este ciclo.
- Aplicar restricciones: stock no negativo, llaves únicas y una configuración activa por ciudad y por pasarela.
- Seed: un producto con stock, una pasarela con nombre genérico, `taxes` con IVA, tarifa base y envío, departamentos y ciudades con código DANE, y tarifas de envío solo para algunas ciudades.
- Documentar el modelo de datos para el README.

**Frontend**
- No aplica.

**Listo cuando:** la base se puede recrear desde cero y el seed deja un producto comprable.

---

## F02 · Consulta de producto y stock

**Objetivo:** exponer el producto activo con precio y `available_stock`.

**Backend**
- `GET /api/v1/products/:productId`.
- Un controller, un servicio, un puerto y un adaptador de persistencia.
- Responder `404` si el producto no existe o está inactivo.
- Tests del servicio y del controller.

**Frontend**
- Se consume en F08.

**Listo cuando:** la API devuelve el producto del seed y el stock disponible.

---

## F03 · Geografía

**Objetivo:** alimentar los selectores de departamento y ciudad.

**Backend**
- `GET /api/v1/departments`.
- `GET /api/v1/departments/:departmentId/cities`.
- Solo registros activos.
- Tests de ambos casos de uso.

**Frontend**
- Se consume en F09.

**Listo cuando:** se pueden listar departamentos y las ciudades de uno de ellos.

---

## F04 · Cotización del checkout

**Objetivo:** calcular el desglose sin guardar nada ni reservar stock.

**Backend**
- `POST /api/v1/checkouts/quote`.
- Validar ítems, producto activo y ciudad activa.
- Calcular IVA, tarifa base y envío según D-011, D-013 y D-014.
- Resolver el envío por `delivery_config` o por el valor por defecto de `taxes`.
- Responder `422` si la ciudad no es válida.
- Tests de cálculo, de ciudad sin tarifa propia y de tipo de cargo no soportado.

**Frontend**
- Se consume en F10.

**Listo cuando:** la cotización del producto del seed devuelve el total esperado y no cambia el stock.

---

## F05 · Creación del checkout y reserva de stock

**Objetivo:** crear la orden en `PENDING_PAYMENT` y devolver los datos del Widget.

**Backend**
- `POST /api/v1/checkouts`.
- Recalcular montos, reutilizar el cliente por email, crear orden, detalle, entrega y pago, y reservar stock en una sola transacción.
- Respetar `orderRequestKey`: la misma llave devuelve la misma orden; la misma llave con otros datos responde `409`.
- Responder `409` si no hay stock.
- Generar la referencia, `expiresAt` y la firma de integridad en el backend.
- Devolver referencia, monto, moneda, firma, llave pública y fecha de expiración.
- Tests de camino feliz, falta de stock, idempotencia y firma.

**Frontend**
- Se consume en F11.

**Listo cuando:** un checkout válido deja el pago en `PENDING` y baja el stock disponible.

---

## F06 · Consulta y confirmación del pago

**Objetivo:** conocer el resultado real en la pasarela y cerrar la orden.

**Backend**
- `PATCH /api/v1/payments/:reference` para guardar el id de la transacción.
- `GET /api/v1/payments/:reference` para devolver el estado y, si sigue `PENDING`, consultar la pasarela.
- Si el resultado es final, actualizar pago, orden y entrega, y confirmar o restaurar el stock con compare-and-set.
- Adaptador HTTP de la pasarela detrás de un puerto.
- Tests de aprobado, rechazado, error, consulta repetida y falla de red sin cambiar el estado.

**Frontend**
- Se consume en F11.

**Listo cuando:** un pago de Sandbox aprobado deja la orden en `PAID` y el stock descontado, y un rechazo restaura el stock.

---

## F07 · Expiración de pagos

**Objetivo:** liberar el stock de pagos vencidos.

**Backend**
- Caso de uso único de expiración.
- Llamarlo al consultar un pago vencido y desde un cron cada minuto.
- Antes de expirar, consultar la pasarela.
- Aplicar el margen de gracia de 120 segundos.
- Tests de expiración, de aprobación encontrada antes de expirar y de ejecución repetida.

**Frontend**
- No aplica. El resultado se ve en F11.

**Listo cuando:** un pago `PENDING` vencido pasa a `EXPIRED` y el stock vuelve a estar disponible.

**Pendiente que afecta este feature:** dónde vive el margen de gracia. Mientras no se decida, el valor es 120 segundos.

---

## F08 · Página de producto

**Objetivo:** primera pantalla del flujo.

**Backend**
- Usa F02.

**Frontend**
- Ruta de producto con nombre, descripción, precio, imagen y stock disponible.
- Selector de cantidad y botón "Pagar con tarjeta de crédito".
- Diseño mobile-first desde el ancho de un iPhone SE.
- Tests de render, stock en cero y selección de cantidad.

**Listo cuando:** en un viewport móvil se ve el producto del seed y se puede pasar al siguiente paso.

---

## F09 · Modal de datos del cliente y entrega

**Objetivo:** capturar los datos sin pedir la tarjeta.

**Backend**
- Usa F03.

**Frontend**
- Modal o drawer con nombre, email, teléfono, documento, destinatario, dirección, departamento y ciudad.
- Validar el formulario antes de continuar.
- Guardar estos datos en el estado del checkout, nunca datos de tarjeta.
- Tests de validación y de carga de ciudades al elegir departamento.

**Listo cuando:** un formulario válido abre el resumen y uno inválido no avanza.

---

## F10 · Resumen de pago

**Objetivo:** mostrar el desglose antes de pagar.

**Backend**
- Usa F04.

**Frontend**
- Backdrop con subtotal, IVA, tarifa base, tarifa de envío y total, calculados por la cotización.
- Botón para pagar.
- Si la cotización falla, mostrar el error y no permitir pagar.
- Tests del desglose y del error de cotización.

**Listo cuando:** al elegir una ciudad, el resumen muestra el total que devolvió el backend.

---

## F11 · Widget, resultado y regreso al producto

**Objetivo:** completar el pago y mostrar el resultado.

**Backend**
- Usa F05 y F06.

**Frontend**
- Al pagar, crear el checkout y abrir el Widget mediante un adaptador simulable en tests.
- Registrar el id que devuelve el Widget.
- Consultar el estado hasta que deje de estar `PENDING`.
- Pantalla de resultado con el estado y el motivo, si existe.
- Volver a la página de producto con el stock actualizado y limpiar el checkout.
- Tests con el Widget simulado para aprobado, rechazado y error.

**Listo cuando:** un pago de Sandbox aprobado y uno rechazado recorren las cinco pantallas.

---

## F12 · Recuperación tras un refresh

**Objetivo:** no perder el progreso si el navegador se recarga.

**Backend**
- No requiere endpoints nuevos. La consulta de pago de F06 permite reanudar.

**Frontend**
- Persistir paso, producto, cantidad, datos de entrega, `orderRequestKey` y referencia del pago.
- Al recargar, restaurar el paso. Si hay un pago pendiente, volver a la pantalla de resultado y reanudar la consulta.
- No persistir datos de tarjeta.
- Tests de restauración en el modal, en el resumen y en un pago pendiente.

**Listo cuando:** recargar en cada paso del flujo recupera el estado correcto.

---

## F13 · Cobertura, README y contrato de la API

**Objetivo:** dejar la entrega documentada y verificable.

**Backend**
- Completar tests hasta superar el 80% de cobertura.
- Publicar Swagger o una colección de Postman.
- README con modelo de datos, cómo correr la API, variables de entorno sin secretos y resultado de cobertura.

**Frontend**
- Completar tests hasta superar el 80% de cobertura.
- README con cómo correr la app, variables `VITE_` y resultado de cobertura.

**Listo cuando:** ambos comandos de cobertura superan el 80% y el README permite levantar el sistema sin ayuda extra.

---

## F14 · Despliegue

**Objetivo:** dejar la app y la API publicadas y conectadas.

**Backend**
- Desplegar la API y la base de datos.
- Cargar el seed en el ambiente desplegado.
- Configurar secretos solo en el proveedor, nunca en el repositorio.

**Frontend**
- Desplegar la SPA apuntando a la URL pública de la API.
- Verificar CORS y el flujo completo en el ambiente publicado.

**Listo cuando:** el flujo de cinco pantallas funciona en las URLs públicas.

**Pendiente que afecta este feature:** confirmar Render, el plan del servicio y dónde se aloja el frontend. El cron de F07 depende de que el backend no se suspenda.

---

## F15 · Extras, solo si sobra tiempo

No forman parte del mínimo para terminar la prueba:

- Factura de compra.
- Webhook de la pasarela, sin cambiar la URL de eventos de la cuenta compartida si eso afecta a otros.
- Registro de request descrito en `LOGGING.md`.
- Cálculo de cargos `PER_QUANTITY`.
- Carrito con varios productos en el frontend.

---

## Pendientes que pueden frenar un feature

| Pendiente | Feature afectado |
|---|---|
| Dónde vive el margen de gracia de 120 segundos | F07 |
| Render, plan del servicio y alojamiento del frontend | F07 y F14 |
