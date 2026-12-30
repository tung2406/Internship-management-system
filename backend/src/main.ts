import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)
  const frontendOrigin = config.get<string>('FRONTEND_ORIGIN')?.trim()

  app.setGlobalPrefix('api')
  app.enableCors({
    origin: frontendOrigin || ['http://localhost:5173', 'http://127.0.0.1:5173'],
  })
  app.enableShutdownHooks()

  await app.listen(Number(config.get<string>('PORT') || '3000'))
}

void bootstrap()
