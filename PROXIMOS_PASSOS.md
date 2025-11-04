# 🎯 Próximos Passos - Pilates Whitelabel App

**Data:** 03/11/2025
**Status Atual:** Backend MVP praticamente completo

---

## 📊 Status Geral do Projeto

### ✅ Módulos Implementados (FASE 1 + 2 + 3)

- [x] Auth (JWT + Guards + Multi-tenant)
- [x] Studios (CRUD)
- [x] Users (CRUD com roles: ADMIN, INSTRUCTOR, CLIENT)
- [x] StudentPlans (Planos de alunos)
- [x] Schedules (Horários fixos semanais)
- [x] Bookings (Agendamentos + Reposição)
- [x] MakeupCredits (Créditos de reposição)
- [x] Cancelamento (regra 8h)
- [x] Sistema de presença/check-in
- [x] RecurringSchedules (horários recorrentes)
- [x] **Themes (Whitelabel)** ✨ Implementado hoje
- [x] **Notifications (Real-time)** ✨ Implementado hoje

### ⏳ Próximos Módulos (Pendentes)

- [ ] Dashboard e Relatórios
- [ ] Sistema de Convites
- [ ] Email Queue (BullMQ + Redis)
- [ ] Push Notifications (Expo)
- [ ] Testes E2E completos
- [ ] Mobile App (React Native + Expo)

---

## 🚀 Roadmap Detalhado

### 📅 FASE 4 - Relatórios e Analytics (1-2 semanas)

#### 4.1 Dashboard Admin (Seção 3.10 do documentation.md)

**Prioridade:** Alta 🔴

**Objetivo:** Tela inicial do admin com métricas principais

**Endpoints a criar:**

```typescript
// dashboard.controller.ts

GET /api/dashboard/stats
Response: {
  totalActiveStudents: number
  totalInstructors: number
  occupancyRate: number  // % de vagas ocupadas na semana
  upcomingClassesToday: number
  bookingsThisWeek: number
  cancelationsThisWeek: number
}

GET /api/dashboard/upcoming-classes
Query: date (optional, default: today)
Response: [{
  scheduleId: string
  time: string
  instructorName: string
  studentsCount: number
  maxCapacity: number
  students: [{ id, name, attended }]
}]

GET /api/dashboard/alerts
Response: [{
  type: 'LOW_OCCUPANCY' | 'NO_INSTRUCTOR' | 'CAPACITY_EXCEEDED'
  severity: 'info' | 'warning' | 'critical'
  message: string
  scheduleId?: string
}]
```

**Cálculos importantes:**

```typescript
// Taxa de ocupação da semana
const occupancyRate = async (studioId: string) => {
  const startOfWeek = dayjs().startOf('week')
  const endOfWeek = dayjs().endOf('week')

  const totalSchedules = await prisma.schedule.count({
    where: { studioId, isActive: true }
  })

  const totalCapacity = totalSchedules * 7 * 8 // schedules * dias * aparelhos

  const totalBookings = await prisma.booking.count({
    where: {
      studioId,
      date: { gte: startOfWeek, lte: endOfWeek },
      status: 'CONFIRMED'
    }
  })

  return (totalBookings / totalCapacity) * 100
}
```

**Tasks:**
1. Criar `dashboard.module.ts`
2. Criar `dashboard.service.ts` com lógica de agregação
3. Criar `dashboard.controller.ts` com 3 endpoints
4. Adicionar cache Redis (TTL 5min)
5. Testes unitários

**Estimativa:** 3-4 dias

---

#### 4.2 Relatórios Básicos

**Prioridade:** Média 🟡

**Relatórios a implementar:**

**1. Relatório de Presença**
```typescript
GET /api/reports/attendance
Query: {
  startDate: string (YYYY-MM-DD)
  endDate: string (YYYY-MM-DD)
  studentId?: string (optional - filtrar por aluno)
}
Response: [{
  studentId: string
  studentName: string
  totalClasses: number
  attended: number
  noShows: number
  cancelled: number
  attendanceRate: number  // %
}]

// Exportar CSV
GET /api/reports/attendance/csv (mesmas queries)
Response: CSV file download
```

**2. Relatório de Ocupação**
```typescript
GET /api/reports/occupancy
Query: {
  startDate: string
  endDate: string
  groupBy: 'day' | 'hour' | 'instructor'
}
Response: [{
  label: string  // "Segunda" ou "09:00" ou "Maria Silva"
  totalCapacity: number
  booked: number
  occupancyRate: number
  noShows: number
}]
```

**3. Histórico do Aluno (Cliente)**
```typescript
GET /api/reports/student-history/:studentId
Query: {
  limit?: number (default: 30)
  offset?: number
}
Response: [{
  date: string
  time: string
  instructorName: string
  status: 'COMPLETED' | 'NO_SHOW' | 'CANCELLED'
  bookingType: 'REGULAR' | 'MAKEUP'
}]
```

**Bibliotecas:**
- `json2csv` para exportar CSV
- `exceljs` (opcional, pós-MVP)

**Tasks:**
1. Criar `reports.module.ts`
2. Criar `reports.service.ts` com queries otimizadas
3. Criar `reports.controller.ts`
4. Implementar geração de CSV
5. Adicionar filtros e paginação
6. Testes

**Estimativa:** 4-5 dias

---

### 📅 FASE 5 - Sistema de Convites (3-4 dias)

**Prioridade:** Alta 🔴

**Objetivo:** Automatizar convite e onboarding de instrutores/alunos

#### 5.1 Backend - Invite System

**Fluxo:**
1. Admin cria usuário (já existe no UsersModule)
2. Sistema gera token único (UUID)
3. Salva em tabela `Invite` com TTL (7 dias)
4. Envia email com link: `https://app.pilates.com/invite/{token}`
5. Usuário clica no link
6. Define senha
7. Primeiro login

**Schema Prisma:**
```prisma
model Invite {
  id        String   @id @default(uuid())
  token     String   @unique @default(uuid())

  studioId  String
  studio    Studio   @relation(fields: [studioId], references: [id])

  userId    String   @unique
  user      User     @relation(fields: [userId], references: [id])

  email     String
  role      Role

  expiresAt DateTime  // now() + 7 dias
  usedAt    DateTime? // null até usar

  createdAt DateTime  @default(now())

  @@index([token])
  @@index([studioId, createdAt])
}
```

**Endpoints:**
```typescript
// Criar convite (automático ao criar usuário)
POST /api/users
Body: { name, email, cpf, role, ... }
→ Cria User + Invite + Envia Email

// Validar token
GET /api/invites/validate/:token
Response: {
  valid: boolean
  user: { name, email, role, studioName }
}

// Aceitar convite
POST /api/invites/accept
Body: { token, password }
Response: { message: 'Convite aceito', accessToken }
```

**Tasks:**
1. Migration: adicionar tabela `Invite`
2. Criar `invites.module.ts`
3. Criar `invites.service.ts`
4. Integrar com `users.service.ts` (hook pós-criação)
5. Criar templates de email
6. Testes

**Estimativa:** 3-4 dias

---

### 📅 FASE 6 - Email Queue (BullMQ + Redis) (2-3 dias)

**Prioridade:** Alta 🔴

**Objetivo:** Sistema assíncrono de envio de emails

#### 6.1 Setup BullMQ

**Dependências:**
```bash
npm install @nestjs/bull bull
npm install @types/bull --save-dev
```

**Configuração:**
```typescript
// app.module.ts
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [
    BullModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST,
        port: parseInt(process.env.REDIS_PORT),
        password: process.env.REDIS_PASSWORD,
      },
    }),
  ],
})
```

#### 6.2 Email Module

**Estrutura:**
```
src/modules/email/
├── email.module.ts
├── email.service.ts          # NodeMailer
├── email.processor.ts        # BullMQ processor
├── templates/
│   ├── welcome.hbs           # Boas-vindas
│   ├── invite.hbs            # Convite
│   ├── reminder.hbs          # Lembrete de aula
│   ├── credits-expiring.hbs  # Créditos expirando
│   └── announcement.hbs      # Comunicado
└── dto/
```

**Jobs disponíveis:**

1. **welcome** - Boas-vindas após cadastro de estúdio
2. **invite** - Convite para instrutor/aluno
3. **reminder-24h** - Lembrete 24h antes da aula
4. **reminder-2h** - Lembrete 2h antes da aula
5. **credits-expiring** - Créditos expiram em 3 dias
6. **announcement** - Comunicado do admin

**Exemplo de uso:**
```typescript
// bookings.service.ts
async cancelBooking(id: string) {
  // ... lógica de cancelamento

  // Adicionar job à fila
  await this.emailQueue.add('booking-cancelled', {
    to: admin.email,
    studentName: student.name,
    date: booking.date,
    time: booking.schedule.startTime,
  });
}
```

**Templates (Handlebars):**
```html
<!-- templates/invite.hbs -->
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Inter, sans-serif; }
    .logo { text-align: center; margin: 20px 0; }
    .btn { background: {{primaryColor}}; color: white; padding: 12px 24px; }
  </style>
</head>
<body>
  <div class="logo">
    <img src="{{studioLogoUrl}}" alt="{{studioName}}" width="150">
  </div>
  <h1>Olá, {{userName}}!</h1>
  <p>Você foi convidado para fazer parte do <strong>{{studioName}}</strong>.</p>
  <p>Clique no botão abaixo para aceitar o convite e definir sua senha:</p>
  <a href="{{inviteLink}}" class="btn">Aceitar Convite</a>
  <p>Este convite expira em 7 dias.</p>
</body>
</html>
```

**Tasks:**
1. Setup BullMQ
2. Criar EmailModule
3. Configurar NodeMailer (Mailtrap em dev)
4. Criar 6 templates Handlebars
5. Criar EmailProcessor com handlers
6. Integrar com outros módulos (Bookings, Users, etc)
7. Testes

**Estimativa:** 2-3 dias

---

### 📅 FASE 7 - Cron Jobs (1 dia)

**Prioridade:** Média 🟡

**Objetivo:** Tarefas agendadas automáticas

**Jobs necessários:**

1. **Expiração de Créditos** (diariamente às 00:01)
```typescript
@Cron('1 0 * * *') // 00:01 todos os dias
async expireCredits() {
  const today = dayjs().format('YYYY-MM-DD')

  const expiredCredits = await prisma.makeupCredit.findMany({
    where: {
      expiresAt: { lt: today },
      creditsAvailable: { gt: 0 }
    },
    include: { user: true }
  })

  for (const credit of expiredCredits) {
    // Zerar créditos
    await prisma.makeupCredit.update({
      where: { id: credit.id },
      data: { creditsAvailable: 0 }
    })

    // Enviar notificação
    await this.notificationsService.create({
      userId: credit.userId,
      type: 'CREDITS_EXPIRED',
      title: 'Créditos expirados',
      message: `${credit.creditsAvailable} créditos expiraram`
    })
  }
}
```

2. **Lembretes de Aula** (a cada 1h)
```typescript
@Cron('0 * * * *') // A cada hora
async sendReminders() {
  const in24h = dayjs().add(24, 'hours')
  const in2h = dayjs().add(2, 'hours')

  // Lembrete 24h
  const bookings24h = await this.getBookingsAt(in24h)
  for (const booking of bookings24h) {
    await this.emailQueue.add('reminder-24h', { booking })
  }

  // Lembrete 2h
  const bookings2h = await this.getBookingsAt(in2h)
  for (const booking of bookings2h) {
    await this.pushService.send('reminder-2h', { booking })
  }
}
```

3. **Limpeza de Invites Expirados** (diariamente às 02:00)
```typescript
@Cron('0 2 * * *')
async cleanupInvites() {
  await prisma.invite.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
      usedAt: null
    }
  })
}
```

**Setup:**
```bash
npm install @nestjs/schedule
```

```typescript
// app.module.ts
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [ScheduleModule.forRoot()],
})
```

**Tasks:**
1. Setup @nestjs/schedule
2. Criar `jobs.service.ts`
3. Implementar 3 cron jobs
4. Testes (mock de datas)

**Estimativa:** 1 dia

---

### 📅 FASE 8 - Mobile App (Expo + React Native) (3-4 semanas)

**Prioridade:** Crítica 🔴

**Objetivo:** App mobile para alunos, instrutores e admins

#### 8.1 Setup (2 dias)

```bash
npx create-expo-app mobile --template blank-typescript
cd mobile

# Navegação
npx expo install expo-router react-native-safe-area-context react-native-screens

# UI
npm install react-native-paper react-native-vector-icons
npx expo install react-native-gesture-handler react-native-reanimated

# State Management
npm install @tanstack/react-query zustand

# Network
npm install axios socket.io-client

# Forms
npm install react-hook-form zod @hookform/resolvers

# Storage
npx expo install @react-native-async-storage/async-storage

# Date
npm install date-fns

# Notifications
npx expo install expo-notifications expo-device
```

#### 8.2 Estrutura (já definida no documentation.md)

Ver seção 4.3 do `documentation.md` para estrutura completa.

#### 8.3 Priorização de Telas

**Semana 1: Auth + Setup**
- [ ] Tela de Login
- [ ] Tela de Seleção de Estúdio
- [ ] Setup de navegação (Expo Router)
- [ ] Configuração de temas dinâmicos
- [ ] Integração com API (axios + interceptors)

**Semana 2: Telas do Aluno**
- [ ] Home (próximas aulas + créditos)
- [ ] Agenda (calendário semanal)
- [ ] Reposição (lista de vagas)
- [ ] Perfil
- [ ] Sistema de notificações

**Semana 3: Telas do Instrutor + Admin**
- [ ] Instrutor: Minhas Aulas
- [ ] Instrutor: Presença (check-in)
- [ ] Admin: Dashboard
- [ ] Admin: Gestão de Usuários
- [ ] Admin: Gestão de Horários

**Semana 4: Polimento + Push**
- [ ] Push Notifications (Expo)
- [ ] Skeleton loaders
- [ ] Error boundaries
- [ ] Onboarding tutorial
- [ ] Testes (React Native Testing Library)

---

### 📅 FASE 9 - Push Notifications (2-3 dias)

**Prioridade:** Média 🟡

**Objetivo:** Notificações push no mobile

#### Setup Expo Push

**Backend:**
```typescript
// push-notifications.service.ts
import { Expo, ExpoPushMessage } from 'expo-server-sdk';

@Injectable()
export class PushNotificationsService {
  private expo = new Expo();

  async sendPush(expoPushToken: string, data: {
    title: string;
    body: string;
    data?: any;
  }) {
    if (!Expo.isExpoPushToken(expoPushToken)) {
      console.error('Token inválido:', expoPushToken);
      return;
    }

    const messages: ExpoPushMessage[] = [{
      to: expoPushToken,
      sound: 'default',
      title: data.title,
      body: data.body,
      data: data.data,
    }];

    const chunks = this.expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await this.expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error('Erro ao enviar push:', error);
      }
    }

    return tickets;
  }
}
```

**Frontend (Mobile):**
```typescript
// hooks/usePushNotifications.ts
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

export function usePushNotifications() {
  const registerForPushNotifications = async () => {
    if (!Device.isDevice) {
      alert('Push notifications só funcionam em dispositivos físicos');
      return;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      alert('Permissão negada para notificações');
      return;
    }

    const token = (await Notifications.getExpoPushTokenAsync()).data;

    // Enviar token para o backend
    await api.post('/users/push-token', { token });

    return token;
  };

  return { registerForPushNotifications };
}
```

**Tasks:**
1. Adicionar campo `expoPushToken` na tabela `User`
2. Criar `push-notifications.service.ts`
3. Integrar com NotificationsGateway
4. Implementar hook no mobile
5. Solicitar permissão no primeiro login
6. Testar notificações

**Estimativa:** 2-3 dias

---

### 📅 FASE 10 - Testes E2E (1 semana)

**Prioridade:** Alta 🔴

**Objetivo:** Garantir que o fluxo completo funciona

#### 10.1 Backend E2E (Jest + Supertest)

**Cenários críticos:**

1. **Fluxo de Agendamento Completo**
```typescript
it('should create booking, cancel, get credit, use credit for makeup', async () => {
  // 1. Login como aluno
  const { token } = await login('aluno@test.com', 'senha123')

  // 2. Criar booking regular
  const booking = await createBooking(token, scheduleId, date)
  expect(booking.status).toBe('CONFIRMED')

  // 3. Cancelar booking (>8h antes)
  await cancelBooking(token, booking.id)

  // 4. Verificar crédito criado
  const credits = await getCredits(token)
  expect(credits.available).toBe(1)

  // 5. Usar crédito para reposição
  const makeup = await createMakeup(token, anotherScheduleId, anotherDate)
  expect(makeup.bookingType).toBe('MAKEUP')

  // 6. Verificar crédito descontado
  const updatedCredits = await getCredits(token)
  expect(updatedCredits.available).toBe(0)
})
```

2. **Tenant Isolation**
```typescript
it('should not allow access to another studio data', async () => {
  const studio1Token = await login('admin@studio1.com', 'senha')
  const studio2Token = await login('admin@studio2.com', 'senha')

  // Tentar acessar usuários do studio2 com token do studio1
  const response = await request(app)
    .get('/api/users')
    .set('Authorization', `Bearer ${studio1Token}`)
    .expect(200)

  // Não deve retornar usuários do studio2
  expect(response.body.every(u => u.studioId === studio1.id)).toBe(true)
})
```

3. **Race Condition - Última Vaga**
```typescript
it('should handle race condition for last available spot', async () => {
  // Criar horário com 1 vaga apenas
  const schedule = await createSchedule({ maxCapacity: 1 })

  // 2 alunos tentam agendar simultaneamente
  const [result1, result2] = await Promise.allSettled([
    createBooking(token1, schedule.id, date),
    createBooking(token2, schedule.id, date),
  ])

  // Um deve ter sucesso, outro deve falhar
  const successes = [result1, result2].filter(r => r.status === 'fulfilled')
  expect(successes).toHaveLength(1)
})
```

**Tasks:**
1. Criar pasta `test/e2e/`
2. Setup database de testes (separado)
3. Criar seeds de teste
4. Escrever 15-20 cenários E2E
5. CI/CD: rodar E2E em cada PR

**Estimativa:** 3-4 dias

#### 10.2 Mobile E2E (Detox)

**Cenários críticos:**

1. Login → Ver agenda → Cancelar aula
2. Login → Ver créditos → Agendar reposição
3. Receber notificação push

**Tasks:**
1. Setup Detox
2. Escrever 5-10 cenários
3. Rodar em CI

**Estimativa:** 2-3 dias

---

## 🎯 Priorização Sugerida

### Semana 1-2
- [x] ✅ Temas (Whitelabel) - **CONCLUÍDO**
- [x] ✅ Notificações (WebSocket) - **CONCLUÍDO**
- [ ] 🔴 Testar sistema de notificações
- [ ] 🔴 Dashboard Admin

### Semana 3
- [ ] 🔴 Relatórios (Presença + Ocupação)
- [ ] 🔴 Sistema de Convites

### Semana 4
- [ ] 🔴 Email Queue (BullMQ)
- [ ] 🟡 Cron Jobs

### Semana 5-8
- [ ] 🔴 Mobile App (Expo)
  - Semana 5: Auth + Setup + Aluno
  - Semana 6: Instrutor + Admin básico
  - Semana 7: Admin completo + Polimento
  - Semana 8: Push + Onboarding

### Semana 9
- [ ] 🔴 Push Notifications
- [ ] 🔴 Testes E2E (Backend)

### Semana 10
- [ ] 🟡 Testes E2E (Mobile)
- [ ] 🟡 Load Testing
- [ ] 🟢 Documentação final

---

## 📝 Checklist Pré-Deploy

Antes de ir para produção:

### Backend
- [ ] Todas variáveis de ambiente documentadas
- [ ] Secrets em ambiente seguro (não em .env)
- [ ] CORS configurado para domínio de produção
- [ ] Rate limiting ativo
- [ ] Helmet.js configurado
- [ ] Logs estruturados (Winston)
- [ ] Sentry configurado
- [ ] Migrations rodadas
- [ ] Seeds de produção (se necessário)

### Database
- [ ] Backup automatizado configurado
- [ ] Índices criados
- [ ] Queries otimizadas (EXPLAIN ANALYZE)
- [ ] Connection pool ajustado

### Redis
- [ ] Configurado em produção
- [ ] Persistence habilitada
- [ ] Monitoramento de memória

### Mobile
- [ ] Build de produção (EAS Build)
- [ ] Ícones e splash screen
- [ ] app.json configurado
- [ ] Permissões documentadas
- [ ] Testado em iOS e Android

### Testes
- [ ] 80%+ de cobertura de código
- [ ] Testes E2E passando
- [ ] Load test realizado (K6/Artillery)
- [ ] Teste manual completo

### Documentação
- [ ] README atualizado
- [ ] API documentada (Swagger/Postman)
- [ ] Fluxos de negócio documentados
- [ ] Troubleshooting guide

---

## 💡 Próxima Ação Imediata

**AGORA (hoje):**
1. ✅ Testar sistema de notificações usando os scripts criados
   - Executar `node backend/test-socket.js`
   - Executar `./backend/test-simulate-cancel.sh`
   - Ver guia completo em `TESTE_SOCKET.md`

**Amanhã:**
2. Implementar Dashboard Admin
   - Endpoints de estatísticas
   - Métricas de ocupação
   - Alertas

**Esta semana:**
3. Relatórios básicos
4. Sistema de convites

---

**Última atualização:** 03/11/2025
**Desenvolvedor:** Claude Code
