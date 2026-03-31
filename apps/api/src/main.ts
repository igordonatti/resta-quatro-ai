import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors(); // Essencial para permitir que o frontend na porta 3000 conecte no 3001
  await app.listen(process.env.PORT ?? 3004);
}
bootstrap();
