# 🔴 Redis - Guia Rápido para o MVP

## 📋 Por que Redis no MVP?

### ✅ Casos de Uso Essenciais

| Funcionalidade | Importância | Benefício |
|----------------|-------------|-----------|
| **Cache de Vagas** | CRÍTICO | Resposta 100x mais rápida (5ms vs 500ms) |
| **Fila de Emails** | IMPORTANTE | Emails assíncronos, não trava requests |
| **Rate Limiting** | SEGURANÇA | Proteção contra ataques de força bruta |
| **WebSocket (futuro)** | ESCALA | Preparado para múltiplos servidores |

---

## 🚀 Setup Rápido

### 1. Docker Compose

```yaml
# docker-compose.yml
version: '3.8'
services:
  redis:
    image: redis:7-alpine
    container_name: pilates_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes

volumes:
  redis_data:
```

### 2. Variáveis de Ambiente

```env
# .env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
```

### 3. Instalação NestJS

```bash
npm install @nestjs/bull bull ioredis
npm install @nestjs/cache-manager cache-manager cache-manager-ioredis
npm install -D @types/bull
```

---

## 💻 Implementação

### Módulo de Cache (Availability)

```typescript
// src/modules/cache/cache.module.ts
import { Module, Global } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-ioredis';
import { ConfigService } from '@nestjs/config';

@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => ({
        store: redisStore,
        host: config.get('REDIS_HOST'),
        port: config.get('REDIS_PORT'),
        ttl: 300, // 5 minutos padrão
      }),
    }),
  ],
  exports: [NestCacheModule],
})
export class CacheModule {}
```

### Service de Disponibilidade

```typescript
// src/modules/availability/availability.service.ts
import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class AvailabilityService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private schedulesService: SchedulesService,
    private bookingsService: BookingsService,
  ) {}

  async getAvailability(studioId: string, date: string) {
    const cacheKey = `availability:${studioId}:${date}`;

    // 1. Tentar buscar do cache
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      console.log('Cache HIT:', cacheKey);
      return cached;
    }

    console.log('Cache MISS:', cacheKey);

    // 2. Calcular vagas (query pesada)
    const schedules = await this.schedulesService.findByStudioAndDate(
      studioId,
      date,
    );

    const availability = await Promise.all(
      schedules.map(async (schedule) => {
        const bookingsCount = await this.bookingsService.countConfirmed(
          schedule.id,
          date,
        );

        return {
          schedule_id: schedule.id,
          start_time: schedule.start_time,
          instructor_name: schedule.instructor.name,
          available: schedule.max_capacity - bookingsCount,
          total: schedule.max_capacity,
        };
      }),
    );

    // 3. Salvar no cache (TTL 5 minutos)
    await this.cacheManager.set(cacheKey, availability, 300);

    return availability;
  }

  async invalidateCache(studioId: string, date: string) {
    const cacheKey = `availability:${studioId}:${date}`;
    await this.cacheManager.del(cacheKey);
    console.log('Cache INVALIDATED:', cacheKey);
  }
}
```

### Invalidação Automática

```typescript
// src/modules/bookings/bookings.service.ts
@Injectable()
export class BookingsService {
  constructor(
    private repository: BookingsRepository,
    private availabilityService: AvailabilityService,
  ) {}

  async create(dto: CreateBookingDto) {
    // 1. Criar booking
    const booking = await this.repository.save(dto);

    // 2. Invalidar cache
    await this.availabilityService.invalidateCache(
      dto.studio_id,
      dto.date,
    );

    return booking;
  }

  async cancel(id: string) {
    const booking = await this.repository.findOne(id);

    // 1. Cancelar
    booking.status = BookingStatus.CANCELLED;
    booking.cancelled_at = new Date();
    await this.repository.save(booking);

    // 2. Invalidar cache
    await this.availabilityService.invalidateCache(
      booking.studio_id,
      booking.date,
    );

    return booking;
  }
}
```

---

## 📧 Fila de Emails (BullMQ)

### Setup

```typescript
// src/modules/notifications/notifications.module.ts
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'email',
    }),
  ],
  providers: [EmailProcessor, EmailService],
})
export class NotificationsModule {}
```

### Processor

```typescript
// src/modules/notifications/email.processor.ts
import { Processor, Process } from '@nestjs/bull';
import { Job } from 'bull';

@Processor('email')
export class EmailProcessor {
  constructor(private emailService: EmailService) {}

  @Process('welcome')
  async sendWelcome(job: Job) {
    console.log('Processing welcome email:', job.data);
    await this.emailService.sendWelcome(
      job.data.email,
      job.data.name,
      job.data.studioName,
    );
  }

  @Process('reminder')
  async sendReminder(job: Job) {
    console.log('Processing reminder email:', job.data);
    await this.emailService.sendReminder(
      job.data.email,
      job.data.className,
      job.data.date,
    );
  }

  @Process('invite')
  async sendInvite(job: Job) {
    console.log('Processing invite email:', job.data);
    await this.emailService.sendInvite(
      job.data.email,
      job.data.role,
      job.data.token,
    );
  }
}
```

### Uso

```typescript
// Adicionar job à fila
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

@Injectable()
export class UsersService {
  constructor(
    @InjectQueue('email') private emailQueue: Queue,
  ) {}

  async createUser(dto: CreateUserDto) {
    const user = await this.repository.save(dto);

    // Enviar email em background (não trava a resposta)
    await this.emailQueue.add('welcome', {
      email: user.email,
      name: user.name,
      studioName: user.studio.name,
    });

    return user;
  }
}
```

---

## 🛡️ Rate Limiting

```typescript
// src/common/guards/throttle.guard.ts
import { ThrottlerGuard } from '@nestjs/throttler';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  // Customizações se necessário
}

// Uso no controller
@Controller('auth')
@UseGuards(CustomThrottlerGuard)
export class AuthController {
  @Post('login')
  @Throttle(5, 60) // 5 tentativas por minuto
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
```

---

## 🔍 Monitoramento

### Comandos Úteis

```bash
# Conectar ao Redis
docker exec -it pilates_redis redis-cli

# Ver todas as chaves
KEYS *

# Ver chaves de availability
KEYS availability:*

# Ver conteúdo de uma chave
GET availability:studio1:2025-10-27

# Ver TTL (tempo de vida)
TTL availability:studio1:2025-10-27

# Apagar todas as chaves (CUIDADO!)
FLUSHDB

# Ver estatísticas
INFO stats

# Monitorar em tempo real
MONITOR
```

### Bull Dashboard (Opcional)

```bash
npm install @bull-board/api @bull-board/nestjs @bull-board/express

# Acessar: http://localhost:3000/admin/queues
```

---

## ⚠️ Pontos Críticos

### ✅ SEMPRE Invalidar Cache Quando:

1. **Booking criado** → `invalidateCache(studioId, date)`
2. **Booking cancelado** → `invalidateCache(studioId, date)`
3. **Booking de reposição** → `invalidateCache(studioId, date)`
4. **Schedule alterado** → `invalidateCache(studioId, '*')` (todos os dias)
5. **Capacidade alterada** → `invalidateCache(studioId, '*')`

### ❌ NÃO Fazer:

- Cachear dados sensíveis sem encriptação
- TTL muito longo (máx. 5-10 minutos para availability)
- Esquecer de invalidar cache (dados ficam desatualizados)
- Usar cache para dados que mudam muito frequentemente

---

## 📊 Performance Esperada

| Operação | Sem Redis | Com Redis | Ganho |
|----------|-----------|-----------|-------|
| GET /availability | ~500ms | ~5ms | **100x** |
| POST /bookings | ~300ms | ~150ms | **2x** |
| Envio de email | ~2000ms (bloqueia) | ~50ms (assíncrono) | **40x** |

---

## 🚀 Deploy no Servidor Próprio

```yaml
# docker-compose.production.yml
version: '3.8'
services:
  redis:
    image: redis:7-alpine
    restart: always
    ports:
      - "127.0.0.1:6379:6379"  # Apenas localhost
    volumes:
      - /var/lib/redis:/data
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    mem_limit: 256m
```

```env
# .env.production
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=strong-password-here
REDIS_DB=0
```

---

## 📚 Referências

- [Redis Documentation](https://redis.io/docs/)
- [NestJS Cache](https://docs.nestjs.com/techniques/caching)
- [NestJS Bull](https://docs.nestjs.com/techniques/queues)
- [Bull Dashboard](https://github.com/felixmosh/bull-board)

---

**Última atualização:** 2025-10-26
