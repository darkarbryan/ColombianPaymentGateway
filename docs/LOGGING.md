# Registro de fallas y de request

> Política de logs de la API. El registro de todas las request está en [D-015](DECISIONS.md). El registro de fallas, los health checks y los errores amigables están en [D-017](DECISIONS.md).
> La entidad de pagos se denomina **Pasarela de pagos colombiana**.

---

## Fallas y excepciones

Las fallas y excepciones sí se guardan, en la tabla `application_error` de la misma base Postgres.

| Campo | Contenido |
|---|---|
| `correlation_id` | Identificador que también se devuelve al frontend |
| `operation` | Operación en curso: health check, checkout, consulta de pago |
| `internal_code` | Código interno de la falla |
| `message` | Mensaje técnico |
| `detail` | Detalle de la excepción, sin secretos ni datos sensibles |
| `payment_reference` | Referencia del pago, si existe |
| `created_at` | Fecha de la falla |

El frontend no consulta esta tabla. Solo recibe un mensaje amigable y el `correlationId`.

---

## Registro de todas las request

El registro de cada request entrante y de cada llamada saliente **no es requisito** para completar la prueba. No se implementa nginx ni una base NoSQL para logs.

Solo si el flujo de checkout, la cobertura de tests, el README y el despliegue ya están cerrados, se agrega un registro mínimo dentro de Nest:

| Origen | Qué registra |
|---|---|
| Request entrante a la API | Identificador de correlación, método, ruta, código HTTP y duración |
| Llamada saliente a la pasarela | Identificador de correlación, destino, método, código HTTP, duración y referencia del pago |

Ese registro, si se hace, sale por la consola del proceso. No se guarda en base de datos en esta prueba.

---

## Qué no se registra

Nunca se escriben en el log ni en `application_error`:

- Datos de tarjeta: número, vencimiento, CVC ni token de tarjeta.
- Número de documento de identidad.
- Cuerpo completo de la request o de la respuesta.
- Cabeceras de autorización.
- Llaves, secretos de integridad, secretos de eventos ni URLs con credenciales.
- Email, teléfono o dirección completos. Si hace falta identificar al cliente, se usa el id de la orden o la referencia del pago.

Los errores de validación pueden registrar el nombre del campo inválido, no el valor enviado.

---

## Qué no cubre

- Nginx no sustituye este registro: no ve las llamadas que la API hace a la pasarela.
- Una base NoSQL no se justifica por volumen en esta prueba.
- Nest Observe, si se vincula, aporta trazas y métricas del framework. No reemplaza esta política ni autoriza a registrar datos sensibles.
