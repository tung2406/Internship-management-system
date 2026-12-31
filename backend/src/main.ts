import { ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { getFrontendOrigins } from './features/auth/guards/origin.guard'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)

  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  app.enableCors({
    origin: getFrontendOrigins(config),
    credentials: true,
    exposedHeaders: ['Retry-After'],
  })
  app.enableShutdownHooks()

  await app.listen(Number(config.get<string>('PORT') || '3000'))
}

void bootstrap()
