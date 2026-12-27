# Especificación de flujo: Checkout

> Describe **cómo funciona** el flujo de compra de principio a fin. El **por qué** de cada regla está en [`DECISIONS.md`](../DECISIONS.md) y se referencia como `D-XXX`.
> La entidad de pagos se denomina **Pasarela de pagos colombiana** (en adelante, "la pasarela").

---

## 1. Objetivo y alcance

**Objetivo:** permitir que un cliente compre un producto pagando con tarjeta de crédito a través del Widget de la pasarela, reservando stock de forma consistente y registrando orden, pago, entrega y factura.

**Dentro del alcance**
- Consulta del producto y su stock disponible.
- Captura de datos del cliente y de entrega.
- Resumen de pago con tarifa base y tarifa de envío.
- Pago con tarjeta mediante el Widget (D-001).
- Confirmación del resultado, actualización de stock, asignación de entrega y emisión de factura.
- Recuperación del progreso tras un refresh del navegador.

**Fuera del alcance**
- Carrito multiproducto en el frontend (la API sí lo soporta, D-009).
- Envío físico (`SHIPPED`, `DELIVERED`) y anulaciones (`VOIDED`).
- Otros medios de pago distintos a tarjeta.

---

## 2. Actores

| Actor | Rol |
|---|---|
| Cliente | Persona que compra desde la SPA, orientada a móvil |
| Frontend (SPA) | Muestra el flujo de 5 pasos y persiste el progreso (D-005) |
| Backend (API) | Calcula montos, reserva stock, firma y confirma pagos (D-002, D-003) |
| Pasarela | Captura la tarjeta en su Widget y procesa la transacción |
| Proceso de expiración | Finaliza pagos `PENDING` vencidos y libera stock (D-006) |

---

## 3. Precondiciones

- El producto existe, está activo (`is_active = true`) y tiene `available_stock > 0`.
- Existe una configuración de pasarela activa con `transaction_time_alive_seconds`.
- Los cargos vigentes están en `taxes` (`VAT`, `BASE_FEE`, `DELIVERY_FEE`) y, si aplica, la tarifa de la ciudad en `delivery_config` (D-013).
- La ciudad de entrega existe y está activa.
- Llaves y secretos de la pasarela disponibles como variables de entorno del backend.

---

## 4. Pasos de pantalla (frontend)

| # | Pantalla | Mecanismo | Acción que avanza |
|---|---|---|---|
| 1 | Producto | Ruta | Elegir cantidad y pulsar "Pagar con tarjeta de crédito" |
| 2 | Datos del cliente y entrega | Modal sobre la página de producto (paso en Redux) | Formulario válido, con ciudad elegida de las listas DANE |
| 3 | Resumen | Backdrop sobre la página de producto (paso en Redux) | Al abrir el resumen se cotiza; pulsar "Pagar" crea el checkout y abre el Widget |
| 4 | Estado final | Ruta de resultado | Pago en estado final |
| 5 | Producto | Ruta | Stock actualizado; se limpia el estado de checkout |

La tarjeta se ingresa en el Widget, después del resumen (consecuencia de D-001).

---

## 5. Flujo principal (pago aprobado)

```mermaid
sequenceDiagram
    actor C as Cliente
    participant F as Frontend
    participant B as Backend
    participant DB as Base de datos
    participant P as Pasarela

    C->>F: Abre la página de producto
    F->>B: GET producto
    B-->>F: Producto, precio y available_stock

    C->>F: Cantidad + datos de cliente y entrega (ciudad DANE)
    F->>F: Genera order_request_key y persiste progreso
    F->>B: POST checkout quote (items, ciudad)
    B-->>F: Desglose: subtotal, IVA, tarifa base, envío, total
    F-->>C: Muestra el resumen con el desglose

    C->>F: Pulsa "Pagar" en el resumen
    F->>B: POST checkout (order_request_key, cliente, entrega, items)
    B->>DB: Transacción: cliente, orden, detalle, entrega, pago PENDING, reserva atómica de stock
    B-->>F: reference, amount_in_cents, currency, firma, llave pública, expiration_time

    F->>P: Abre el Widget con esos datos
    C->>P: Ingresa la tarjeta y paga
    P-->>F: Callback con id de la transacción

    F->>B: Registra el id de la transacción de la pasarela
    loop Mientras el pago siga PENDING
        F->>B: GET estado del pago
        B->>P: GET transacción por id
        P-->>B: Estado
    end
    B->>DB: Transacción: pago APPROVED (compare-and-set), orden PAID, entrega ASSIGNED, confirmar stock, factura
    B-->>F: APPROVED
    F-->>C: Pantalla de resultado y vuelta al producto con stock actualizado
```

**Pasos detallados**

1. **Consulta de producto.** El backend devuelve el producto activo con `price_in_cents` vigente y `available_stock`.
2. **Captura de datos.** El frontend valida el formulario y genera un `order_request_key` (UUID) para este intento de compra (D-010). El progreso se persiste en `localStorage`, nunca datos de tarjeta (D-005).
3. **Checkout.** El backend, en una sola transacción de base de datos:
   1. Valida la solicitud (sección 8).
   2. Si ya existe una orden con ese `order_request_key`, devuelve esa orden sin crear nada (idempotencia).
   3. Reutiliza el cliente por `email` o lo crea.
   4. Recalcula montos con precios y la tarifa de envío vigente (configuración de la ciudad o valor por defecto) y los guarda como snapshot (D-008, D-013). La cotización previa no se reutiliza como precio.
   5. Crea `orders` (`PENDING_PAYMENT`), `order_detail`, `delivery` (`PENDING`) y `payment` (`PENDING`, con `reference` única y `expires_at`).
   6. Reserva el stock con la sentencia atómica condicionada, ordenada por `product_id` (D-010).
   7. Genera la firma de integridad (D-002).
4. **Pago en el Widget.** El frontend abre el Widget con `reference`, `amount_in_cents`, `currency`, firma, llave pública y `expiration_time` igual a `expires_at`.
5. **Registro de la transacción.** Con el `id` que devuelve el callback, el frontend lo registra en el backend (`payment.gateway_transaction_id`). El estado que reporta el callback solo se usa para la experiencia de usuario (D-003).
6. **Confirmación.** Mientras el pago siga `PENDING`, el frontend consulta al backend y el backend consulta la pasarela (D-006).
7. **Finalización.** Al obtener un estado final, el backend aplica la transición correspondiente (sección 7) en una sola transacción y con compare-and-set sobre `payment.status = 'PENDING'`.
8. **Resultado.** El frontend muestra el resultado, limpia el estado de checkout y vuelve a la página de producto con el stock actualizado.

---

## 6. Flujos alternativos y de error

| Caso | Detección | Resultado |
|---|---|---|
| Datos inválidos | Validación del checkout | `400`; no se crea nada |
| Producto inexistente o inactivo | Validación del checkout | `404`; no se crea nada |
| Ciudad inexistente o inactiva | Validación de la cotización o del checkout | `422`; no se crea nada |
| Ciudad sin `delivery_config` | Resolución de tarifa | Se aplica el valor por defecto de `DELIVERY_FEE` en `taxes` |
| Stock insuficiente | La reserva atómica no afecta filas | `409`; se revierte toda la orden; el frontend informa y refresca el producto |
| Doble clic o refresh en "Pagar" | `order_request_key` ya existe | Se devuelve la orden existente; no se reserva stock de nuevo |
| Misma `order_request_key` con datos distintos | Comparación con la orden existente | `409`; se rechaza la solicitud |
| Cliente cierra el Widget sin pagar | Callback sin transacción | El pago sigue `PENDING`; puede reabrir el Widget con la misma referencia mientras no expire |
| Pago rechazado (incluye fondos insuficientes) | Pasarela devuelve `DECLINED` + `status_message` | Pago `DECLINED`, orden `FAILED`, entrega `CANCELLED`, stock restaurado; se muestra el motivo |
| Error de procesamiento | Pasarela devuelve `ERROR` + `status_message` | Igual que rechazado, con estado `ERROR` |
| Falla de red al consultar la pasarela | Timeout o error HTTP | Sin cambios; el pago sigue `PENDING` y se reintenta. El usuario ve un mensaje amigable y la falla se guarda con su `correlationId` (D-017) |
| Health check de la pasarela fallido | `GET /api/v1/health/payment-gateway` | Se informa que el proveedor de pagos no está disponible y que debe intentar más tarde |
| Health check propio fallido | `GET /api/v1/health` | Mensaje genérico: el servicio no está disponible, intenta más tarde |
| Pago vencido | `expires_at` + margen de gracia superado (al consultar o por el cron) | Se consulta la pasarela antes de expirar; si sigue sin resultado: pago y orden `EXPIRED`, entrega `CANCELLED`, stock restaurado |
| Aprobación tardía sobre pago expirado | Pasarela reporta `APPROVED` después de `EXPIRED` | Se intenta reservar de nuevo; sin stock, la orden queda marcada para revisión o anulación (D-010) |
| Finalización concurrente (polling, webhook, expiración) | Compare-and-set no afecta filas | El segundo actor no hace nada |
| Refresh del navegador | Estado persistido en `localStorage` | Se restaura el paso; si hay pago `PENDING`, se reanuda la consulta de estado |

Un pago `DECLINED`, `ERROR` o `EXPIRED` cierra la orden. Un nuevo intento de compra genera un nuevo `order_request_key` y una nueva orden.

---

## 7. Máquinas de estado

### Pago (`payment.status`)

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> APPROVED
    PENDING --> DECLINED
    PENDING --> ERROR
    PENDING --> EXPIRED
    APPROVED --> VOIDED: fuera de alcance
```

### Orden (`orders.status`)

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT
    PENDING_PAYMENT --> PAID: pago APPROVED
    PENDING_PAYMENT --> FAILED: pago DECLINED / ERROR
    PENDING_PAYMENT --> EXPIRED: pago EXPIRED
```

### Entrega (`delivery.status`)

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> ASSIGNED: pago APPROVED
    PENDING --> CANCELLED: pago DECLINED / ERROR / EXPIRED
    ASSIGNED --> SHIPPED: fuera de alcance
    SHIPPED --> DELIVERED: fuera de alcance
```

### Efecto de cada transición del pago

| Transición del pago | Orden | Entrega | Stock (por línea, cantidad `q`) | Factura |
|---|---|---|---|---|
| Creación `PENDING` | `PENDING_PAYMENT` | `PENDING` | `available -= q`, `reserved += q` | — |
| `PENDING → APPROVED` | `PAID` | `ASSIGNED` | `reserved -= q` | Se emite |
| `PENDING → DECLINED` / `ERROR` | `FAILED` | `CANCELLED` | `reserved -= q`, `available += q` | — |
| `PENDING → EXPIRED` | `EXPIRED` | `CANCELLED` | `reserved -= q`, `available += q` | — |

---

## 8. Reglas de negocio

**Validación del checkout (D-009)**
- `order_request_key` obligatorio, formato UUID.
- Lista de ítems no vacía, sin productos repetidos, `quantity` entera y mayor que cero.
- Productos existentes y activos.
- Datos del cliente: nombre completo, email válido, teléfono y documento.
- Datos de entrega: destinatario, dirección, ciudad activa (id o código DANE) y teléfono.
- El frontend **no** envía montos: el backend los calcula. La cotización es solo de lectura.

**Cálculo de montos (D-008, D-011)**, en centavos enteros y redondeando a pesos enteros:
- Subtotal de línea = `unit_price_in_cents × quantity` (precio con IVA incluido).
- IVA de línea (`VAT`, `PERCENTAGE`, 19%) = subtotal de línea − (subtotal de línea / 1,19).
- Subtotal de la orden = suma de subtotales de línea.
- Tarifa base (`BASE_FEE`, `PERCENTAGE`) = 1,5% del subtotal de la orden.
- Tarifa de envío (`DELIVERY_FEE`, `FIXED`) = `delivery_config.value_in_cents` de la ciudad si existe y está activa; si no, el valor por defecto de `taxes` ($10.000 COP). Se cobra una vez por orden.
- `PER_QUANTITY` no se usa en este flujo. Un cargo activo con un tipo que el caso de uso no sepa calcular hace fallar la cotización o el checkout (D-014).
- Total = subtotal + tarifa base + tarifa de envío.
- `payment.amount_in_cents` = `orders.total_in_cents`.

**Firma de integridad (D-002)**
- `SHA256(reference + amount_in_cents + currency + expiration_time + secreto_de_integridad)`, generada solo en el backend.
- Al Widget se envía además `taxInCents.vat` con el IVA de los productos (informativo, ya incluido en el total).

**Expiración (D-012)**
- `expires_at` = creación del pago + 600 segundos; se envía al Widget como `expirationTime`.
- Se expira al consultar un pago vencido y mediante un cron cada minuto, con 120 segundos de margen de gracia.

**Stock y concurrencia (D-007, D-010)**
- Reserva y restauración con sentencias atómicas condicionadas, nunca leer-y-luego-escribir.
- Restricciones `CHECK` de no negatividad.
- Toda finalización usa compare-and-set sobre `payment.status = 'PENDING'`.
- Cada operación ocurre en una sola transacción de base de datos.

**Snapshots (D-008)**
- Las columnas snapshot se escriben al crear el registro y nunca se modifican.
- Al confirmar un pago se valida contra `orders.total_in_cents`, sin recalcular.

**Datos sensibles**
- Nunca se reciben ni almacenan datos de tarjeta.
- Los datos personales del cliente no se registran en logs.

---

## 9. Endpoints involucrados (propuesta)

> Contrato publicado en Swagger en `/api/docs`.

| Método | Ruta | Propósito |
|---|---|---|
| `GET` | `/api/v1/health` | Salud de nuestra API y de Postgres |
| `GET` | `/api/v1/health/payment-gateway` | Salud de la pasarela, consultada desde el backend |
| `GET` | `/api/v1/products/:productId` | Producto con precio y stock disponible |
| `GET` | `/api/v1/departments` | Departamentos activos con código DANE |
| `GET` | `/api/v1/departments/:departmentId/cities` | Ciudades activas del departamento con código DANE |
| `POST` | `/api/v1/checkouts/quote` | Cotiza el desglose sin persistir ni reservar stock (D-013) |
| `POST` | `/api/v1/checkouts` | Recalcula, crea orden, entrega y pago `PENDING`, reserva stock y devuelve los datos del Widget (`201`, o `200` si es una repetición idempotente) |
| `PATCH` | `/api/v1/payments/:reference` | Registra el `gateway_transaction_id` devuelto por el Widget |
| `GET` | `/api/v1/payments/:reference` | Estado actual del pago; si sigue `PENDING`, el backend sincroniza con la pasarela |
| `POST` | `/api/v1/webhooks/payment-gateway` | Opcional: recibe `transaction.updated` y valida el checksum (D-006) |

---

## 10. Postcondiciones

| Resultado | Orden | Pago | Entrega | Stock | Factura |
|---|---|---|---|---|---|
| Aprobado | `PAID` | `APPROVED` | `ASSIGNED` | Unidades descontadas definitivamente | Emitida |
| Rechazado o error | `FAILED` | `DECLINED` / `ERROR` | `CANCELLED` | Restaurado | — |
| Expirado | `EXPIRED` | `EXPIRED` | `CANCELLED` | Restaurado | — |

En todos los casos el frontend limpia el estado de checkout y vuelve a la página de producto con el stock vigente.

---

## 11. Pendientes que afectan este flujo

- En el plan gratuito de Render la API puede suspenderse; el cron corre mientras la instancia está despierta y la consulta de un pago vencido también expira (D-012, D-021).
- La API limita requests por IP y valida formato de los datos de entrega y de la referencia del pago (D-022).
- Dónde vive el margen de gracia de expiración.
