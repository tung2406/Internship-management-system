import { type NestApplicationOptions, ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { getFrontendOrigins } from './features/auth/guards/origin.guard'

export async function createApp(options?: NestApplicationOptions) {
  const app = await NestFactory.create(AppModule, options)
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
  return app
}

async function bootstrap() {
  const app = await createApp()
  const config = app.get(ConfigService)
  app.enableShutdownHooks()
  await app.listen(Number(config.get<string>('PORT') || '3000'))
}

if (require.main === module) void bootstrap()
