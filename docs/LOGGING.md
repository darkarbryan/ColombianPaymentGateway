# Registro de request

> Política de logs de la API. La decisión de alcance está en [D-015](DECISIONS.md).
> La entidad de pagos se denomina **Pasarela de pagos colombiana**.

---

## Alcance de esta prueba

El registro de request **no es requisito** para completar la prueba. No se implementa nginx ni una base NoSQL para logs.

Solo si el flujo de checkout, la cobertura de tests, el README y el despliegue ya están cerrados, se agrega un registro mínimo dentro de Nest:

| Origen | Qué registra |
|---|---|
| Request entrante a la API | Identificador de correlación, método, ruta, código HTTP y duración |
| Llamada saliente a la pasarela | Identificador de correlación, destino, método, código HTTP, duración y referencia del pago |

El identificador de correlación se genera al entrar la request y se reutiliza en las llamadas salientes que esa request provoque, para poder seguir un pago de punta a punta.

Funciona igual en local y en el despliegue: el log sale por la consola del proceso. No se guarda en base de datos en esta prueba.

---

## Qué no se registra

Nunca se escriben en el log:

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
