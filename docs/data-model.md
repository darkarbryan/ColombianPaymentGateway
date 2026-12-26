# Modelo de datos

> Persistencia de la prueba. Las reglas están en [`DECISIONS.md`](DECISIONS.md), decisiones D-007, D-008 y D-013.
> La entidad de pagos se denomina **Pasarela de pagos colombiana**.
> Llaves, secretos y URLs de la pasarela no se guardan en la base de datos.
> Toda tabla tiene `id` UUID, `is_active`, `created_at` y `updated_at`. El esquema solo cambia con migraciones.

## Cómo recrear la base

Desde `api-for-eshop-payment-gateway`, con Postgres de Docker en el puerto `5433`:

```bash
pnpm db:reset
```

Ese comando borra el esquema `public`, aplica las migraciones y carga el seed. El seed se puede repetir con `pnpm seed`. Para aplicar solo las migraciones pendientes: `pnpm migration:run`. Arrancar la API no crea ni modifica tablas.

## Tablas

| Tabla | Rol |
|---|---|
| `category` | Categoría del catálogo |
| `product` | Producto con precio vigente en centavos e IVA incluido |
| `product_stock` | `available_stock` y `reserved_stock`, ambos `>= 0` |
| `payment_gateway` | Pasarela con nombre genérico |
| `payment_gateway_configuration` | Tiempo de vida del pago. Una sola configuración activa por pasarela |
| `customer` | Cliente. El email es único |
| `orders` | Orden y snapshot del desglose. `order_request_key` es única |
| `order_detail` | Línea de la orden con snapshot de precio. Única por orden y producto |
| `payment` | Intento de pago. `reference` única. A lo sumo un pago `APPROVED` por orden |
| `department` | Departamento con código DANE de 2 dígitos |
| `city` | Ciudad con código DANE de 5 dígitos |
| `taxes` | IVA, tarifa base y tarifa de envío |
| `delivery_config` | Tarifa de envío de una ciudad. Una sola activa por ciudad |
| `delivery` | Entrega de la orden, con snapshot de ciudad y dirección |
| `application_error` | Fallas técnicas. El frontend no consulta esta tabla |

La factura queda fuera de este ciclo.

## Seed

- Un producto activo: **Auriculares inalámbricos**, id `8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a`, precio `11900000` centavos, stock disponible `20`.
- Una pasarela llamada `Pasarela de pagos colombiana`, con `transaction_time_alive_seconds = 600`.
- Cargos: `VAT` 19%, `BASE_FEE` 1,5% y `DELIVERY_FEE` de `1000000` centavos.
- Los 33 departamentos y sus ciudades, con código DANE.
- Tarifa de envío propia solo para Bogotá D.C., Medellín, Cali y Barranquilla. El resto usa el valor por defecto de `DELIVERY_FEE`.

## Restricciones

- Stock disponible y reservado no negativos.
- Cantidad de una línea mayor que cero.
- Una configuración de pasarela activa por pasarela.
- Una tarifa de envío activa por ciudad.
- Como máximo un pago aprobado por orden.
