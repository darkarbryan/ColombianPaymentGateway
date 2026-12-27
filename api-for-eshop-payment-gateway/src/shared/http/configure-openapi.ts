import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Publishes the OpenAPI contract and Swagger UI for the versioned API. */
export function configureOpenApi(app: INestApplication): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('API de la tienda')
      .setDescription(
        'Contrato de la tienda y del checkout con la Pasarela de pagos colombiana. Los errores al cliente incluyen code, message y correlationId.',
      )
      .setVersion('1')
      .build(),
  );

  SwaggerModule.setup('api/docs', app, document);
}
