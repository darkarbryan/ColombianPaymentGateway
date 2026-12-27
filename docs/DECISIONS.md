# Registro de decisiones

> En toda la documentación de este repositorio, la entidad de pagos se denomina **Pasarela de pagos colombiana**.
> Las URLs, llaves y secretos de la pasarela viven únicamente en variables de entorno y nunca se versionan.

---

## D-001 · Usar el Widget de la Pasarela de pagos colombiana para el pago con tarjeta

**Estado:** Aceptada · **Área:** Frontend / Backend

**Contexto**
La prueba exige capturar datos de tarjeta, mostrar un resumen y procesar el pago contra el Sandbox de la pasarela. La pasarela ofrece un Widget embebible (script + `WidgetCheckout`) que captura la tarjeta dentro de su propio iframe y crea la transacción.

**Decisión**
El pago se realiza a través del Widget de la pasarela.

**Consecuencias**
- Los datos de la tarjeta (número, CVC, vencimiento) **nunca pasan por nuestro frontend ni por nuestro backend**. Esto simplifica el manejo de datos sensibles (OWASP / PCI).
- El formulario de tarjeta, la validación y la detección de franquicia (VISA / MasterCard) los resuelve el Widget, no código propio.
- El orden real del flujo queda: Producto → Datos de entrega (modal propio) → Resumen (backdrop) → Widget (tarjeta) → Estado final → Producto.
- La transacción en la pasarela la crea el Widget. El backend no la crea; la **consulta** con el `id` que devuelve el Widget para conocer el resultado real.
- El Widget se integra como un adaptador aislado en el frontend para poder simularlo en las pruebas unitarias.

---

## D-002 · La firma de integridad se genera en el backend a partir de datos calculados por el servidor

**Estado:** Aceptada · **Área:** Backend / Frontend

**Contexto**
El Widget exige una firma de integridad: `SHA256(referencia + montoEnCentavos + moneda [+ fechaExpiración] + secretoIntegridad)`. El secreto de integridad no puede exponerse en el navegador.

**Decisión**
- El frontend **no envía montos** para firmar. Envía la intención de compra (producto, cantidad, cliente y datos de entrega).
- El backend calcula el monto con los precios de la base de datos (producto × cantidad + tarifa base + tarifa de envío), valida el stock, crea la transacción en estado `PENDING`, genera la referencia única y la firma.
- El backend responde con lo que necesita el Widget: referencia, monto en centavos, moneda, firma, llave pública y, opcionalmente, la fecha de expiración.

**Consecuencias**
- Un usuario no puede alterar el precio desde el navegador: la firma solo es válida para el monto que calculó el servidor.
- Se cumple el paso exigido de "crear la transacción en `PENDING` en el backend y obtener un número de transacción" antes de pagar.

---

## D-003 · El resultado del pago se confirma siempre en el backend

**Estado:** Aceptada · **Área:** Backend / Frontend

**Decisión**
El estado que devuelve el callback del Widget en el navegador se usa solo para la experiencia de usuario. El frontend envía el `id` de la transacción de la pasarela al backend, y el backend consulta el estado real en la API de la pasarela. Con ese resultado actualiza la transacción y, solo si el pago fue aprobado, asigna la entrega y confirma la salida del stock reservado (ver D-007).

**Consecuencias**
- El frontend necesita consultar periódicamente (*polling*) al backend mientras la transacción siga en `PENDING`.
- Opcional (mejora de resiliencia): recibir el webhook de eventos de la pasarela, validando su firma con el secreto de eventos.

---

## D-004 · MUI (Material UI) como librería de componentes del frontend

**Estado:** Aceptada · **Área:** Frontend

**Contexto**
Se busca acortar tiempo de desarrollo con una librería equivalente a Angular Material. La prueba referencia explícitamente el componente *Backdrop* de Material Design.

**Decisión**
Usar MUI con un tema propio (paleta, tipografía, breakpoints mobile-first). Componentes base: `Dialog` / `Drawer` inferior para el modal de entrega, `Backdrop` para el resumen de pago, `TextField`, `Button`, `Card`, `Skeleton`.

**Consecuencias**
- Los layouts propios se construyen con Flexbox / Grid (sistema `sx`, `Stack`, `Grid`), como recomienda la prueba.
- Se debe cuidar el tamaño del bundle (importaciones por componente) para que la app cargue rápido.

---

## D-005 · Flujo de 5 pasos: rutas para pantallas + paso del checkout en Redux

**Estado:** Aceptada · **Área:** Frontend

**Decisión**
- Rutas (React Router) solo para las pantallas completas: página de producto y página de resultado de la transacción.
- El modal de datos de entrega y el backdrop de resumen se muestran sobre la página de producto y se controlan con el paso actual guardado en el slice de checkout de Redux.
- El estado mínimo del checkout (paso, producto, cantidad, datos de entrega, referencia / id de transacción) se persiste en `localStorage` para recuperar el progreso tras un refresh. Nunca se persisten datos de tarjeta.

**Consecuencias**
- La página de resultado es recargable: con la referencia persistida reanuda la consulta del estado al backend.
- Al finalizar, se limpia el estado de checkout y se vuelve a la página de producto con el stock actualizado.

---

## Estructura de carpetas del frontend (propuesta base)

```
src/
  app/            store, router, tema MUI, providers
  pages/          ProductPage, ResultPage
  features/
    products/     consulta de producto y stock, ProductCard, StockBadge
    checkout/     slice de paso, DeliveryFormDialog, PaymentSummaryBackdrop,
                  useCreateCheckout, usePaymentWidget
    transactions/ consulta de estado, useTransactionStatus (polling), ResultView
  infrastructure/ cliente HTTP, adaptador / cargador del script del Widget
  shared/         componentes genéricos, formato COP, validadores, utilidades
```

---

## D-006 · El resultado del pago se obtiene por consulta activa (polling); el webhook es opcional

**Estado:** Aceptada · **Área:** Backend

**Contexto**
La pasarela informa el resultado de dos formas: consultando `GET /v1/transactions/{id}` o recibiendo el evento `transaction.updated` en una URL de eventos (webhook). Sus estados posibles son `PENDING`, `APPROVED`, `DECLINED`, `VOIDED` y `ERROR`. No existen estados específicos para "fondos insuficientes" ni para "timeout": el motivo de un rechazo o error llega en `status_message`, y el timeout es responsabilidad del comercio.

**Decisión**
- Mecanismo principal: el backend consulta la transacción en la pasarela con el `id` devuelto por el Widget hasta obtener un estado final.
- El timeout se gestiona con un estado propio `EXPIRED`: cada pago tiene un `expires_at` calculado con `transaction_time_alive_seconds` (ver D-007). Un pago vencido que sigue en `PENDING` se marca `EXPIRED` y libera su stock reservado.
- Un fallo de red al consultar la pasarela no cambia el estado: el pago sigue `PENDING` y se reintenta.
- Webhook: mejora opcional de resiliencia. Si se implementa, valida el checksum (`SHA256` de los valores de `signature.properties` leídos dinámicamente + `timestamp` + secreto de eventos) y responde siempre `200` a eventos válidos.

**Razones**
- Encaja con el paso de la prueba "actualizar la transacción con el resultado en el backend".
- La cuenta Sandbox es compartida entre candidatos y no debe modificarse; configurar la URL de eventos afectaría a otros.
- Funciona en local sin URL pública HTTPS.

**Consecuencias**
- Las transiciones de estado son idempotentes: solo se procesa un pago que siga en `PENDING`, de modo que polling y webhook nunca dupliquen movimientos de stock.
- `status_message` se persiste para mostrar el motivo en la pantalla de resultado.

---

## D-007 · Modelo de datos

**Estado:** Aceptada · **Área:** Backend

**Convenciones generales**
- Toda entidad de persistencia extiende una entidad base con `id` UUID, `is_active`, `created_at` y `updated_at`.
- El booleano común se llama `is_active` (`DEFAULT true`). En órdenes, pagos y entregas, `status` sigue siendo el estado de negocio enumerado.
- Dinero siempre en enteros en centavos (`bigint`) más `currency` (COP); nunca punto flotante.
- El esquema se crea y se modifica solo con migraciones. La API arranca con `synchronize: false` y `migrationsRun: false`.
- `order` es palabra reservada en SQL: la tabla se llama `orders`.
- Llaves, secretos y URLs de la pasarela **no** se guardan en base de datos.

**Entidades por contexto**

| Contexto | Entidad | Campos principales |
|---|---|---|
| Catálogo | `category` | `name` (único), `description`, `is_active` |
| Catálogo | `product` | `category_id`, `name`, `description`, `price_in_cents`, `currency`, `image_url`, `is_active` |
| Inventario | `product_stock` | `id` UUID, `product_id` (único y FK, 1:1), `available_stock >= 0`, `reserved_stock >= 0 NOT NULL DEFAULT 0`, `is_active` |
| Pasarelas | `payment_gateway` | `name` (genérico, sin marca), `description`, `is_active` |
| Pasarelas | `payment_gateway_configuration` | `payment_gateway_id`, `transaction_time_alive_seconds NOT NULL DEFAULT 600` (ver D-012), `is_active` (máximo una activa por pasarela, índice único parcial) |
| Cliente | `customer` | `full_name`, `email` (único, llave natural para reutilizar), `phone_number`, `legal_id_type`, `legal_id`, `is_active` |
| Compra | `orders` | `customer_id`, `order_request_key` (única, ver D-010), `status` (`PENDING_PAYMENT`, `PAID`, `FAILED`, `EXPIRED`), desglose de valores (ver D-008) |
| Compra | `order_detail` | `order_id`, `product_id`, `quantity > 0`, snapshot de precio (ver D-008); único (`order_id`, `product_id`) |
| Pago | `payment` | `order_id`, `payment_gateway_configuration_id`, `reference` (única), `gateway_transaction_id` (única, nula hasta conocerla), `amount_in_cents`, `currency`, `status` (`PENDING`, `APPROVED`, `DECLINED`, `VOIDED`, `ERROR`, `EXPIRED`), `status_message`, `payment_method_type`, `expires_at`, `finalized_at` |
| Geografía | `department` | `dane_code` (único, 2 dígitos), `name`, `is_active` |
| Geografía | `city` | `department_id`, `dane_code` (único, 5 dígitos), `name`, `is_active`; único (`department_id`, `name`) |
| Configuración | `taxes` | `code` (único), `name`, `description`, `value_type` (enum `FIXED`, `PERCENTAGE`, `PER_QUANTITY`; ver D-014), `default_value`, `currency` (solo si el valor es un monto), `is_active` (ver D-013) |
| Configuración | `delivery_config` | `tax_id` (impuesto de envío), `city_id`, `value_in_cents >= 0`, `is_active` (máximo una activa por ciudad, índice único parcial; ver D-013) |
| Entrega | `delivery` | `order_id` (único), `city_id`, snapshot de nombres de ciudad y departamento, destinatario, `address_line_1`, `address_line_2`, `phone_number`, `delivery_fee_in_cents`, `status` (`PENDING`, `ASSIGNED`, `SHIPPED`, `DELIVERED`, `CANCELLED`) |
| Facturación | `purchase_invoice` | `invoice_number` (consecutivo, único), `order_id` (único), `payment_id` (único), snapshot del cliente y de valores, `issued_at` (prioridad baja: extra no exigido) |
| Operación | `application_error` | `correlation_id`, `operation`, `internal_code`, `message`, `detail`, `payment_reference` (opcional), `created_at` (ver D-017) |

**Relaciones**
- `category` 1 — N `product`; `product` 1 — 1 `product_stock`.
- `payment_gateway` 1 — N `payment_gateway_configuration`.
- `customer` 1 — N `orders`; `orders` 1 — N `order_detail`; `product` 1 — N `order_detail`.
- `orders` 1 — N `payment` (reintentos), con a lo sumo un pago `APPROVED`.
- `orders` 1 — 1 `delivery`; `orders` 1 — 1 `purchase_invoice`.
- `department` 1 — N `city`; `city` 1 — N `delivery`; `city` 1 — N `delivery_config`.
- `taxes` 1 — N `delivery_config`.

**Stock con reserva**
- Checkout: `available_stock -= q` y `reserved_stock += q`, con actualización atómica condicionada (`available_stock >= q`).
- Pago aprobado: `reserved_stock -= q` (la unidad sale definitivamente).
- Pago rechazado, con error o expirado: `reserved_stock -= q` y `available_stock += q`.

**Ciclo de vida dentro de una transacción de base de datos**
1. Checkout: reutilizar o crear `customer` → crear `orders` (`PENDING_PAYMENT`), `order_detail`, `delivery` (`PENDING`) y `payment` (`PENDING`, con `reference` y `expires_at`) → reservar stock.
2. Aprobado: `payment` → `APPROVED`, `orders` → `PAID`, `delivery` → `ASSIGNED`, confirmar stock, emitir `purchase_invoice`.
3. Rechazado / error / expirado: actualizar `payment` y `orders`, `delivery` → `CANCELLED`, liberar stock.

**Índices**
`payment(reference)` y `payment(gateway_transaction_id)` únicos; `payment(status, expires_at)` para expirar pagos; `orders(customer_id)`; `order_detail(order_id)`.

**Consecuencias**
- Se cubren las entidades exigidas por la prueba: stock, transacciones (`payment`), clientes y entregas.
- Los datos personales del cliente no se registran en logs. Nunca se almacenan datos de tarjeta.

---

## D-008 · Snapshots de precios y datos en registros transaccionales

**Estado:** Aceptada · **Área:** Backend

**Contexto**
Precios, tarifas e impuestos pueden cambiar con el tiempo, incluso entre el checkout y la confirmación del pago.

**Decisión**
El catálogo guarda siempre el valor **vigente**; cada registro transaccional copia el valor **del momento de la compra**:

| Entidad | Snapshot |
|---|---|
| `order_detail` | `product_name`, `unit_price_in_cents`, `subtotal_in_cents` y, si el impuesto es por línea, `tax_rate` y `tax_in_cents` |
| `orders` | `currency`, `subtotal_in_cents`, `base_fee_in_cents`, `delivery_fee_in_cents`, `tax_rate`, `tax_in_cents`, `total_in_cents` |
| `delivery` | `delivery_fee_in_cents` y la dirección completa |
| `payment` | `amount_in_cents` y `currency` (deben ser iguales a `orders.total_in_cents`) |
| `purchase_invoice` | Datos del cliente (nombre, tipo y número de documento, email) y desglose completo de valores |

**Reglas**
- Las columnas snapshot se escriben una sola vez, al crear el registro, y ningún caso de uso las modifica.
- Al confirmar un pago se valida contra `orders.total_in_cents`; nunca se recalcula con precios vigentes.
- Las tarifas e impuestos vigentes viven en `taxes` y `delivery_config` (D-013) y se copian a la orden en el checkout.
- No se crea tabla de historial de precios: los snapshots son suficientes para el alcance de la prueba.

---

## D-009 · Arquitectura multiproducto; la prueba opera con un solo producto

**Estado:** Aceptada · **Área:** Backend / Frontend

**Decisión**
- El backend y el modelo de datos soportan órdenes con varios productos y distintas cantidades: el checkout recibe una lista de ítems (`productId`, `quantity`).
- Para esta prueba, el seed del backend contiene **un solo producto** y el frontend opera el flujo de un producto con selector de cantidad (el checkout envía una lista de un ítem).

**Reglas del checkout**
- Lista no vacía, sin productos repetidos, `quantity > 0`, productos existentes y activos.
- Reserva de stock todo-o-nada en una sola transacción; si un producto no tiene stock, se revierte toda la orden y se informa qué producto falló.
- Las filas de stock se actualizan ordenadas por `product_id` para evitar deadlocks.
- Tarifa base y tarifa de envío se cobran una vez por orden; subtotales e impuestos por línea.
- Un único pago (Widget) y una única entrega por orden.

**Consecuencias**
- Un carrito multiproducto en el frontend queda como mejora futura, sin cambios en el contrato de la API.

---

## D-010 · Consistencia del stock ante concurrencia y condiciones de carrera

**Estado:** Aceptada · **Área:** Backend

**Contexto**
El stock que ve el cliente es `available_stock`. Se descuenta al iniciar el intento de pago, queda retenido en `reserved_stock` mientras el pago está `PENDING`, sale definitivamente si se aprueba y se restaura si falla, se rechaza o expira (ver D-007). Varios actores pueden tocar el mismo stock o el mismo pago al mismo tiempo: compradores simultáneos, el polling, el webhook y el proceso de expiración.

**Decisión**

1. **Reserva atómica, sin leer-y-luego-escribir.** El descuento se hace en una sola sentencia condicionada en la base de datos (`UPDATE ... SET available_stock = available_stock - q, reserved_stock = reserved_stock + q WHERE product_id = ? AND available_stock >= q`). Si no afecta exactamente una fila, no hay stock: se revierte la transacción y la API responde `409 Conflict`. Nunca se valida el stock en memoria para después escribirlo.
2. **Restricciones `CHECK` como última defensa.** `available_stock >= 0` y `reserved_stock >= 0` en la tabla: si un error lógico intentara dejar stock negativo, la base de datos lo rechaza.
3. **Transición de estado con compare-and-set.** Toda finalización de un pago (aprobado, rechazado, error, expirado) empieza con `UPDATE payment SET status = ? WHERE id = ? AND status = 'PENDING'`. Solo quien afecta la fila continúa y mueve el stock en la misma transacción; quien llega tarde (polling, webhook o expiración) no hace nada. Esto evita restaurar o confirmar stock dos veces.
4. **Una sola transacción de base de datos por operación.** La reserva junto con la creación de orden, detalle, entrega y pago; y la finalización junto con los movimientos de stock, orden, entrega y factura. O todo se aplica, o nada.
5. **Orden fijo de bloqueo.** En órdenes multiproducto las filas de stock se actualizan ordenadas por `product_id` para evitar deadlocks.
6. **Nivel de aislamiento `READ COMMITTED`.** Es suficiente gracias a las sentencias condicionadas; no se requiere `SERIALIZABLE` ni columnas de versión.
7. **Idempotencia del checkout.** El frontend genera un UUID por intento de compra, la llave de solicitud de orden (`order_request_key`), la persiste en el estado para sobrevivir a un refresh y la envía en el checkout. El backend la guarda en `orders.order_request_key` con restricción única: un doble clic o un reintento con la misma llave devuelve la orden existente y no reserva stock dos veces.

**Caso borde: aprobación tardía después de expirar**
Si el pago se marca `EXPIRED` y libera el stock, pero el cliente termina pagando en la pasarela después, habría un cobro sin stock retenido. Mitigaciones:
- Enviar al Widget un `expirationTime` igual a `expires_at`, para que la pasarela no permita pagar después de ese momento.
- Antes de marcar un pago como `EXPIRED`, consultar su estado en la pasarela. Si ya está `APPROVED`, se procesa como aprobado.
- La expiración local aplica un margen de gracia sobre el `expirationTime` enviado a la pasarela.
- Si aun así llega una aprobación sobre un pago ya expirado, se intenta reservar de nuevo el stock con la misma sentencia atómica. Si no hay unidades, la orden queda marcada para revisión o anulación, y el caso se registra en logs.

**Consecuencias**
- El stock mostrado puede quedar desactualizado en el frontend, pero el backend es la única fuente de verdad: el frontend maneja el `409` informando que no hay unidades suficientes y refresca el producto.
- Se deben escribir tests unitarios de los casos de uso para el `409` por falta de stock, la finalización duplicada (no-op) y el caso de aprobación tardía.

---

## D-011 · IVA, tarifas y cálculo del total

**Estado:** Aceptada · **Área:** Backend / Frontend

**Contexto**
La prueba exige que el resumen muestre el valor del producto, una tarifa base que se suma siempre y una tarifa de envío. En Colombia, el precio mostrado al consumidor es el precio final con impuestos. El Widget acepta un detalle de IVA (`taxInCents.vat`) que es informativo: no se suma al total, se asume incluido en `amount_in_cents`.

**Decisión**
- **IVA del 19% solo sobre el producto**, con `price_in_cents` almacenado **con IVA incluido**. El desglose se calcula por línea: base = `subtotal_línea / 1,19`, IVA = `subtotal_línea − base`.
- **Tarifa base: 1,5% del subtotal de productos** (con IVA incluido). Se calcula sobre el subtotal y no sobre el total, porque el total ya contiene la tarifa.
- **Tarifa de envío: $10.000 COP por defecto** si la ciudad no tiene una configuración propia en `delivery_config` (ver D-013). El ejemplo de esta decisión usa ese valor por defecto.
- **Total** = subtotal de productos + tarifa base + tarifa de envío.
- Se envía al Widget `taxInCents.vat` con la suma del IVA de los productos.
- `tax_rate` se almacena como entero en puntos básicos (`1900`), nunca en punto flotante.
- Todos los valores calculados (IVA, tarifa base) se redondean a pesos enteros (mitad hacia arriba) y se guardan en centavos.

**Ejemplo** (un producto de $119.000 con IVA incluido)

| Concepto | Valor |
|---|---|
| Producto (base $100.000 + IVA $19.000) | $119.000 |
| Tarifa base (1,5% de $119.000) | $1.785 |
| Tarifa de envío | $10.000 |
| **Total** | **$130.785** |

**Simplificación asumida**
La tarifa base y la tarifa de envío se muestran sin IVA. En un escenario real, la tarifa base como servicio también causaría IVA.

**Consecuencias**
- El resumen muestra "Subtotal (IVA incluido)" con su desglose de base e IVA, la tarifa base, la tarifa de envío y el total.
- Todos estos valores se copian como snapshot en la orden y en la factura (D-008).

---

## D-012 · Tiempo de vida del pago y mecanismo de expiración

**Estado:** Aceptada · **Área:** Backend

**Contexto**
La pasarela no define una expiración por defecto: el parámetro `expiration-time` del Widget es opcional y lo decide el comercio. El tiempo debe cubrir lo que tarda el cliente en ingresar la tarjeta y una posible validación de su banco, sin bloquear el stock reservado demasiado tiempo.

**Decisión**
- `transaction_time_alive_seconds` = **600** (10 minutos) por defecto en `payment_gateway_configuration`.
- `payment.expires_at` = creación del pago + `transaction_time_alive_seconds`. Se envía al Widget como `expirationTime`.
- Margen de gracia de la expiración local: **120 segundos** después de `expires_at`, configurable.
- La expiración se ejecuta por **dos mecanismos** que llaman al mismo caso de uso:
  1. **Verificación al consultar:** al consultar un pago `PENDING` vencido, se expira en ese momento.
  2. **Cron cada minuto:** procesa por lotes los pagos `PENDING` vencidos que nadie consulta (por ejemplo, si el cliente cerró la pestaña), usando el índice `payment(status, expires_at)`.
- Antes de expirar un pago, se consulta su estado en la pasarela. Si ya tiene un resultado final, se aplica ese resultado en vez de expirarlo (D-010).

**Consecuencias**
- Ambos mecanismos pueden coincidir sin riesgo gracias al compare-and-set (D-010).
- El cron depende del despliegue: `@nestjs/schedule` si el backend es un proceso siempre activo (ECS), o una regla programada de EventBridge si corre en Lambda. Por eso la expiración es un caso de uso independiente del mecanismo que la dispara.

---

## D-013 · Geografía DANE, impuestos configurables y tarifa de envío por ciudad

**Estado:** Aceptada · **Área:** Backend / Frontend

**Contexto**
La tarifa de envío varía por ciudad de Colombia. El resumen de pago se muestra antes de crear la orden, por lo que el frontend necesita el desglose sin persistir nada. Los códigos DIVIPOLA del DANE identifican departamentos y municipios sin ambigüedad de tildes o nombres.

**Decisión**

**Geografía**
- `department` y `city` se identifican por su código DANE. La llave primaria sigue siendo UUID; el código DANE es la llave natural usada en el seed y en las consultas.
- El seed futuro carga los departamentos y ciudades de Colombia. La configuración específica de envío puede limitarse a un subconjunto de ciudades.

**Entidad `taxes`**
Catálogo de cargos configurables (impuestos y tarifas):

| `code` | `name` | `value_type` | `default_value` |
|---|---|---|---|
| `VAT` | IVA | `PERCENTAGE` | `1900` (puntos básicos, 19%) |
| `BASE_FEE` | Tarifa base | `PERCENTAGE` | `150` (puntos básicos, 1,5%) |
| `DELIVERY_FEE` | Tarifa de envío | `FIXED` | `1000000` centavos ($10.000 COP) |

- `value_type` es obligatorio: sin él, `default_value` no distingue un porcentaje de un monto (ver D-014).
- Los porcentajes se guardan en puntos básicos; los montos fijos y por cantidad, en centavos.
- `margin_of_grace` de expiración **no** es un impuesto: permanece como configuración operativa (D-012).

**Entidad `delivery_config`**
- Referencia el impuesto de envío (`tax_id` del registro `DELIVERY_FEE`) y la ciudad (`city_id`).
- `value_in_cents` reemplaza el valor por defecto solo para esa ciudad.
- Como máximo una configuración activa por ciudad.

**Resolución de la tarifa de envío**
1. Si existe un `delivery_config` activo para la ciudad y el impuesto de envío, se usa `value_in_cents`.
2. Si no existe, se usa `taxes.default_value` del impuesto `DELIVERY_FEE`.
3. La ciudad debe existir y estar activa. Una ciudad inexistente o inactiva se rechaza con `422`.

**Cotización**
- `POST /api/v1/checkouts/quote` recibe los ítems y la ciudad, calcula el desglose (subtotal, IVA, tarifa base, tarifa de envío, total) y **no persiste ni reserva stock**.
- El resumen del frontend usa esta cotización. El frontend no calcula montos.
- Al crear el checkout, el backend **recalcula** con la configuración vigente. La cotización no congela el precio: el snapshot ocurre al crear la orden (D-008).

**Consultas de geografía**
- `GET /api/v1/departments` y `GET /api/v1/departments/:departmentId/cities` alimentan los selectores del formulario de entrega.

**Consecuencias**
- Toda ciudad activa puede recibir envío: si no tiene tarifa propia, aplica el valor por defecto.
- El formulario de entrega deja de usar ciudad y departamento como texto libre: el cliente elige de las listas.
- `delivery` guarda `city_id` y, como snapshot, los nombres de ciudad y departamento al momento de la compra.
- Cambiar una tarifa no altera órdenes ya creadas.

---

## D-014 · Tipo de valor de los cargos en `taxes`

**Estado:** Aceptada · **Área:** Backend

**Contexto**
Un mismo catálogo guarda porcentajes (IVA, tarifa base) y montos (tarifa de envío). Sin un tipo explícito, el valor por defecto es ambiguo. Además, un cargo podría cobrarse por unidad y no una sola vez por orden.

**Decisión**
`taxes.value_type` es un enum con tres valores:

| `value_type` | Cálculo |
|---|---|
| `FIXED` | El valor se aplica una vez por orden |
| `PERCENTAGE` | El valor, en puntos básicos, se aplica sobre la base que corresponda al código del cargo |
| `PER_QUANTITY` | `valor en centavos × cantidad total de unidades de la orden` |

**Alcance de esta prueba**
- El modelo y el seed usan `PERCENTAGE` para `VAT` y `BASE_FEE`, y `FIXED` para `DELIVERY_FEE`.
- `PER_QUANTITY` queda disponible en el modelo, pero ningún cargo de esta prueba lo usa. La tarifa de envío se cobra una vez por orden (D-011).
- Si un cargo activo tiene un `value_type` que el caso de uso de cotización o checkout no sabe calcular, la operación se rechaza. No se ignora el cargo en silencio.
- `delivery_config.value_in_cents` sigue siendo un monto fijo en centavos. No hereda el enum, porque el envío de esta prueba es fijo.

**Consecuencias**
- Implementar el cálculo de `PER_QUANTITY` no es requisito para completar el flujo. Solo se implementa si aparece un cargo que lo necesite.
- Los tests del cálculo cubren `PERCENTAGE`, `FIXED` y el rechazo de un tipo no soportado.

---

## D-015 · Registro de request sin nginx ni base NoSQL

**Estado:** Aceptada · **Área:** Backend

**Contexto**
Se evaluó registrar todas las request que recibe la API y todas las llamadas que la API hace hacia afuera, guardar esos logs en una base NoSQL por velocidad, y usar nginx para capturarlos. El plazo es de dos días y el backend todavía es el scaffold de Nest. La rúbrica puntúa el flujo de pago, la API, la cobertura de tests y el despliegue.

**Decisión**
- No se usa nginx para este fin. Nginx solo ve las request entrantes; no ve las llamadas salientes de Nest hacia la pasarela.
- No se agrega una base NoSQL. El volumen de la prueba no justifica una segunda base, y operarla consume tiempo del flujo, los tests y el despliegue.
- No se persiste el registro de todas las request. Las fallas y excepciones sí se guardan en Postgres, según D-017.
- Si al final sobra tiempo, el registro mínimo se hace dentro de Nest y funciona igual en local y en el despliegue:
  1. Un interceptor registra cada request entrante.
  2. El adaptador de la pasarela registra cada llamada saliente.
- El detalle de qué se registra y qué se omite está en [`LOGGING.md`](LOGGING.md).

**Razones**
- Una tabla en la misma base SQL sería más simple que NoSQL, pero tampoco es necesaria para aprobar la prueba.
- Nest Observe, ya presente en el scaffold, aporta trazas y métricas si se vincula. No reemplaza un log propio, y tampoco es requisito de la rúbrica.

**Consecuencias**
- La prioridad de implementación es el flujo de checkout, los tests y el despliegue.
- El registro de request, si se implementa, nunca incluye datos de tarjeta, documentos de identidad completos, secretos ni cuerpos completos de las request.

---

## D-016 · Reglas de arquitectura y de código

**Estado:** Aceptada · **Área:** Backend / Frontend

**Decisión**
Las reglas de arquitectura hexagonal, un controller por endpoint, módulos por contexto, módulo compartido, nombres en inglés, comentarios en inglés, responsabilidad única, desarrollo iterativo y organización del frontend quedan en [`ARCHITECTURE.md`](ARCHITECTURE.md).

**Consecuencias**
- La lógica y las validaciones de negocio viven en los servicios, no en los controllers.
- Los puertos se usan como los define la arquitectura hexagonal.
- Los commits los hace el autor del repositorio. El asistente no figura como coautor.
- No se usa el nombre de la marca en código ni en documentación.

---

## D-017 · Rutas de la pasarela, health checks, errores amigables y registro de fallas

**Estado:** Aceptada · **Área:** Backend / Frontend

**Contexto**
El frontend no debe ver detalles internos de la API ni de la integración con la pasarela. Para depurar, el error real tiene que quedar guardado. Además, el usuario debe saber si puede intentar pagar o si conviene esperar.

**Decisión**

**Variables del backend**
La URL base, las rutas y las llaves de la pasarela viven solo en el `.env` del backend, que no se versiona. Nombres previstos:

| Variable | Uso |
|---|---|
| `PAYMENT_GATEWAY_BASE_URL` | Prefijo de las llamadas a Sandbox |
| `PAYMENT_GATEWAY_MERCHANT_INFO_PATH` | Información del comercio y health check de la pasarela |
| `PAYMENT_GATEWAY_TRANSACTION_PATH` | Consulta de una transacción por id |
| `PAYMENT_GATEWAY_PUBLIC_KEY` | Health check y dato público para abrir el Widget |
| `PAYMENT_GATEWAY_PRIVATE_KEY` | Consulta de la transacción desde el servidor |
| `PAYMENT_GATEWAY_INTEGRITY_SECRET` | Firma del monto |
| `PAYMENT_GATEWAY_EVENTS_SECRET` | Solo si se implementa el webhook |

La consulta de una transacción usa la llave privada y ocurre solo en el backend. El frontend recibe únicamente variables `VITE_`: URL de nuestra API, llave pública y URL del script del Widget.

**Health checks**
- `GET /api/v1/health` comprueba que nuestra API y Postgres responden.
- `GET /api/v1/health/payment-gateway` hace que nuestro backend consulte la información del comercio en la pasarela.
- Si falla el de la pasarela, el usuario ve que el proveedor de pagos no está disponible y que debe intentar más tarde.
- Si falla el nuestro, el mensaje es genérico: el servicio no está disponible, intenta más tarde. No se atribuye esa falla al proveedor de pagos.
- El frontend consulta estos health checks al entrar a pagar. No se consulta la pasarela en cada request.
- Si la pasarela falla durante la confirmación de un pago, el pago sigue `PENDING`, se reintenta y el usuario ve un mensaje amigable.

**Errores hacia el frontend**
- La respuesta lleva un código estable, un mensaje para el usuario y un `correlationId`.
- No se devuelven stack traces, SQL, URLs internas, nombres de llaves, cuerpos crudos de la pasarela ni mensajes técnicos de excepciones.
- Un pago rechazado es un resultado de negocio y puede mostrar un motivo seguro. Una falla de integración se oculta y se guarda.

**Registro de fallas**
- Las excepciones y fallas de integración se guardan en `application_error`, en la misma base Postgres.
- Se guarda fecha, `correlationId`, operación, código interno, mensaje técnico, detalle y referencia del pago si existe.
- No se guardan datos de tarjeta, documento completo, secretos ni el cuerpo entero de la request.
- El frontend no consulta esta tabla.
- Esto no autoriza a guardar todas las request. Ese registro sigue fuera del alcance, según D-015 y [`LOGGING.md`](LOGGING.md).

**Consecuencias**
- El health check de la pasarela y el registro de fallas entran en la base del backend y en el modelo de datos, no como extra final.
- Los tests cubren los dos health checks, la respuesta amigable y que el detalle técnico no sale al cliente.

---

## D-018 · Postgres y API en Docker; frontend en local durante el desarrollo

**Estado:** Aceptada · **Área:** Backend / Frontend

**Decisión**
- Postgres corre en Docker. En esta máquina se publica en el puerto `5433`, porque el `5432` puede estar ocupado.
- El backend tiene `Dockerfile` y un servicio en `docker-compose`, para levantar API y base con un comando al probar o desplegar.
- En desarrollo diario, la API se ejecuta con `pnpm start:dev` y se conecta al Postgres de Docker.
- El frontend se desarrolla con Vite en local. En el despliegue se publica en Vercel (D-021).

**Consecuencias**
- No es necesario instalar Postgres en la máquina.
- El `.env` local usa `localhost:5433`. Dentro de Compose, la API usa el host `postgres` y el puerto `5432`.

---

## D-019 · Prefijo `api` y versión en la URI

**Estado:** Aceptada · **Área:** Backend

**Decisión**
- El prefijo global es `api`, sin la versión.
- La versión viaja en la URI con el versionado de Nest. La versión por defecto es `1`, así que las rutas actuales siguen en `/api/v1/...`.
- Un endpoint futuro puede declarar otra versión, por ejemplo `2`, y publicarse en `/api/v2/...` sin mover el resto de la API.

**Consecuencias**
- `v1` no queda fijo dentro del prefijo global.
- Los controllers actuales no declaran versión: heredan la versión por defecto.

---

## D-020 · Entidad base y esquema solo por migraciones

**Estado:** Aceptada · **Área:** Backend

**Decisión**
- Las entidades de persistencia extienden `BaseEntity`, con `id` UUID, `is_active`, `created_at` y `updated_at`.
- El booleano compartido es `is_active`. El `status` enumerado de orden, pago y entrega se conserva como estado de negocio.
- Crear o editar tablas se hace con migraciones versionadas. `synchronize` y `migrationsRun` quedan en `false`: arrancar la API no altera el esquema.

**Consecuencias**
- `product_stock` tiene `id` propio y `product_id` único.
- Una base ya creada con el esquema inicial se actualiza con la migración siguiente, sin recrear las tablas.

---

## D-021 · API y base en Render; frontend en Vercel

**Estado:** Aceptada · **Área:** Backend / Frontend

**Decisión**
- La API y Postgres se publican en Render, según el Blueprint `render.yaml`.
- El plan de la API y de la base es `free`. La base gratuita vence a los 30 días.
- El frontend se publica en Vercel. `eShopForPaymentGateway/vercel.json` reescribe las rutas de la SPA a `index.html` y agrega headers de seguridad.
- Los secretos de la pasarela se cargan en Render. `VITE_API_URL` y `VITE_WIDGET_SCRIPT_URL` se cargan en Vercel. Ninguno se versiona.
- `CORS_ORIGIN` en Render es la URL pública de Vercel. Puede listar varios orígenes separados por coma, por ejemplo producción y una vista previa.
- El contenedor de la API aplica migraciones y seed antes de escuchar. El proceso Nest sigue sin `synchronize` ni `migrationsRun`.
- El seed no reinicia el stock si el producto ya tiene existencias.

**Consecuencias**
- El plan gratuito suspende la API cuando no hay tráfico. El cron de expiración solo corre mientras la instancia está despierta. Al consultar un pago `PENDING` vencido, la expiración se aplica igual (D-012).
- El navegador llama a la API pública de Render desde el origen de Vercel.

---

## D-022 · Controles contra abuso, inyección y XSS

**Estado:** Aceptada · **Área:** Backend / Frontend

**Decisión**
- Cada IP puede hacer 120 requests por minuto. Crear un checkout queda en 10 por minuto y el health de la pasarela en 20 por minuto. `GET /api/v1/health` no entra en ese límite, porque Render lo usa para saber si la API está viva.
- Detrás de Render, la API confía en un proxy para leer la IP real.
- El cuerpo JSON se limita a 32 KB.
- La API responde headers de seguridad y oculta `X-Powered-By`. El recurso puede leerse desde el origen de Vercel.
- Los identificadores de producto, departamento y pago deben ser UUID. Cantidad, teléfono, documento y textos de entrega tienen formato y tamaño máximos.
- Las consultas SQL usan parámetros. React muestra los textos como texto, no como HTML.
- Un 429 responde con mensaje amigable y `correlationId`. Solo las fallas 5xx se guardan en `application_error`, para que un abuso de validación no llene la base.

**Consecuencias**
- Un cliente que excede el límite recibe `RATE_LIMIT_EXCEEDED`.
- El frontend valida nombre, teléfono y documento antes de enviar el checkout.

---

## Pendientes por decidir

- Dónde vive el margen de gracia de expiración (120 s), que no forma parte de `taxes`.
