# Reglas de arquitectura y de código

> Estas reglas aplican a todo el código y la documentación del repositorio.
> La entidad de pagos se denomina **Pasarela de pagos colombiana**. La palabra de la marca no aparece en código, comentarios, nombres, commits, seeds ni documentación.
> Las decisiones de negocio y de diseño están en [`DECISIONS.md`](DECISIONS.md).

---

## Reglas comunes

- Funciones, variables, constantes y enums se nombran en inglés y en `camelCase`.
- Los nombres son intuitivos y no demasiado largos.
- Los comentarios de funciones y de módulos se escriben en inglés.
- Se aplican clean code y SOLID, con foco en responsabilidad única.
- El desarrollo es iterativo: cada ciclo deja un feature, fix o equivalente listo para un commit. Los commits los hace el autor del repositorio. El asistente no se incluye como coautor y no crea commits.

---

## Backend

### Arquitectura hexagonal

El backend se organiza en puertos y adaptadores:

| Capa | Responsabilidad |
|---|---|
| Adaptador de entrada | Controller. Recibe la request HTTP y delega. No contiene lógica de negocio. |
| Aplicación | Servicios y casos de uso. Aquí viven las validaciones y reglas de negocio. |
| Puertos | Interfaces que el dominio y la aplicación usan para hablar con el exterior: persistencia, pasarela, reloj, etc. |
| Adaptadores de salida | Implementaciones de los puertos: base de datos, cliente HTTP de la pasarela. |
| Dominio | Entidades y reglas que no dependen de Nest, de la base de datos ni de la pasarela. |

Los puertos se definen como en la arquitectura hexagonal: el caso de uso depende de la interfaz, y el módulo registra qué adaptador la implementa.

### Un controller por endpoint

- Cada ruta o endpoint tiene su propio archivo de controller.
- Cada archivo de controller contiene una sola función de controller.
- El controller no valida reglas de negocio, no calcula montos y no accede a la base de datos. Llama al servicio del caso de uso y traduce el resultado a la respuesta HTTP.
- Las entidades de persistencia extienden la entidad base de `shared`. El esquema se modifica solo con migraciones.

### Un módulo por contexto

- Cada endpoint vive en el módulo de su contexto: por ejemplo productos, checkout, pagos o geografía.
- Un módulo no importa el controller de otro módulo.
- Lo que varios módulos necesitan se expone desde el módulo `shared`, que permite compartir servicios entre los módulos de la aplicación.
- `shared` no es un lugar para reglas de un solo contexto. Si una función solo la usa checkout, vive en checkout.

### Estructura de carpetas del backend

```
src/
  modules/
    products/
      controllers/          un archivo por endpoint
      services/             casos de uso y validaciones de negocio
      ports/                interfaces
      adapters/             persistencia
      products.module.ts
    checkout/
    payments/
    geography/
  shared/                   servicios compartidos entre módulos
  main.ts
```

Cada módulo puede ajustar nombres internos, pero respeta la separación: controller, servicio, puerto y adaptador.

### Nombres en el backend

- Clases en `PascalCase`: `GetProductController`, `CreateCheckoutService`.
- Archivos en `kebab-case` con sufijo de rol: `get-product.controller.ts`, `create-checkout.service.ts`.
- Funciones, variables, constantes y enums en `camelCase`, como indica la regla común.

---

## Frontend

El PDF de la prueba exige una SPA en React o Vue, Redux o Vuex con alineación a Flux, y un diseño mobile-first. No prescribe nombres de carpetas. La organización estándar adoptada es por funcionalidad, ya acordada en D-004 y D-005:

```
src/
  app/            store, router, tema MUI, providers
  pages/          ProductPage, ResultPage
  features/
    products/     consulta de producto y stock
    checkout/     paso del checkout, entrega, resumen, cotización, Widget
    transactions/ estado del pago y resultado
  infrastructure/ cliente HTTP, adaptador del Widget
  shared/         componentes genéricos, formato y utilidades
```

- Cada feature concentra su estado, sus hooks y sus componentes.
- Un hook tiene una sola responsabilidad.
- El Widget y el cliente HTTP viven en adaptadores, para poder simularlos en los tests.
- El estado global va en Redux. No se guardan datos de tarjeta en Redux ni en `localStorage`.

---

## Qué no entra en estas reglas

- El detalle del flujo de checkout está en [`flows/checkout-flow.md`](flows/checkout-flow.md).
- La política de logs está en [`LOGGING.md`](LOGGING.md).
