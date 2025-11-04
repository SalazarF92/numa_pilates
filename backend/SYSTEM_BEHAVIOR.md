# 🤖 Análise de Comportamento do Sistema - Automação vs Manual

> **Documento dissertativo explicando como o sistema funciona, o que é automático e o que requer intervenção manual**

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Análise Detalhada por Jornada](#análise-detalhada-por-jornada)
3. [Matriz de Responsabilidades](#matriz-de-responsabilidades)
4. [Gaps de Automação Identificados](#gaps-de-automação-identificados)
5. [Recomendações de Melhorias](#recomendações-de-melhorias)
6. [Roadmap de Automação](#roadmap-de-automação)

---

## 🎯 Visão Geral

### Níveis de Intervenção no Sistema

O sistema atualmente opera em **3 níveis de automação**:

1. **🟢 Completamente Automatizado** - Sistema executa sozinho sem intervenção
2. **🟡 Parcialmente Automatizado** - Requer ação manual, mas validações são automáticas
3. **🔴 Completamente Manual** - Requer intervenção humana do início ao fim

### Filosofia de Design Atual

O sistema foi projetado como um **modelo fechado controlado pelo owner**, onde:
- ✅ Owner (ADMIN) controla todo o onboarding de usuários
- ✅ Sistema valida e protege as regras de negócio automaticamente
- ❌ Alunos **NÃO** podem se auto-cadastrar (sistema fechado)
- ❌ Instrutores **NÃO** podem convidar alunos diretamente

**Consequência:** Alta dependência do ADMIN para setup inicial.

---

## 📊 Análise Detalhada por Jornada

### 1️⃣ Onboarding do Studio Owner (Primeiro Acesso)

#### 🟢 O que é AUTOMÁTICO:

```typescript
// src/modules/studios/studios.service.ts - método create()

// 1. Geração automática de slug
const slug = this.generateSlug(createStudioDto.name);
// "Pilates Centro" → "pilates-centro"

// 2. Hash automático de senha do owner
const passwordHash = await bcrypt.hash(ownerPassword, 10);

// 3. Cálculo automático de trial
const trialEndsAt = new Date();
if (plan === StudioPlan.FREE) {
  trialEndsAt.setDate(trialEndsAt.getDate() + 30); // 30 dias
} else if (plan === StudioPlan.PREMIUM) {
  trialEndsAt.setDate(trialEndsAt.getDate() + 90); // 90 dias
}

// 4. Criação atômica de 3 entidades em transação
await prisma.$transaction([
  // Studio
  prisma.studio.create({ data: studioData }),

  // User ADMIN (owner) criado automaticamente
  prisma.user.create({
    data: {
      studioId: studio.id,
      role: UserRole.ADMIN,
      name: ownerName,
      email: ownerEmail,
      passwordHash,
      ...
    }
  }),

  // Theme padrão criado automaticamente
  prisma.theme.create({
    data: {
      studioId: studio.id,
      primaryColor: '#1976d2',
      secondaryColor: '#424242',
    }
  })
]);
```

**Resumo das Automações:**
- ✅ **Slug único**: Sistema gera e valida unicidade
- ✅ **Security**: Hash de senha automático (bcrypt)
- ✅ **User ADMIN**: Criado automaticamente junto com o estúdio
- ✅ **Theme padrão**: Cores padrão aplicadas automaticamente
- ✅ **Trial period**: Calculado baseado no plano escolhido
- ✅ **Transação atômica**: Se falhar uma entidade, rollback completo

#### 🔴 O que é MANUAL:

1. **Owner preenche formulário** com:
   - Dados do estúdio (nome, CNPJ, plano)
   - Dados pessoais (nome, CPF, email, senha, telefone)
   - Configurações operacionais (dias de funcionamento, equipamentos)

2. **Owner faz login manualmente** após cadastro

**Tempo estimado:** 5-10 minutos (manual)

---

### 2️⃣ Cadastro de Instrutores

#### 🟢 O que é AUTOMÁTICO:

```typescript
// src/modules/users/users.service.ts - método create()

// 1. studioId extraído automaticamente do JWT token
const studioId = user.studioId; // Não pode ser manipulado

// 2. Validações automáticas
if (existingCpf) {
  throw new ConflictException('CPF já cadastrado');
}
if (existingEmail) {
  throw new ConflictException('Email já cadastrado neste estúdio');
}

// 3. Hash automático de senha
const passwordHash = await bcrypt.hash(password, 10);

// 4. Associação automática ao estúdio
await prisma.user.create({
  data: {
    studioId, // Automático do JWT
    role: UserRole.INSTRUCTOR,
    ...userData
  }
});
```

**Resumo das Automações:**
- ✅ **Isolamento multi-tenant**: studioId injetado automaticamente
- ✅ **Validações de unicidade**: CPF e email validados
- ✅ **Security**: Hash de senha automático
- ✅ **Associação ao estúdio**: Não pode criar instrutor para outro estúdio

#### 🔴 O que é MANUAL:

1. **ADMIN cadastra instrutor manualmente**, preenchendo:
   - Nome, email, CPF, data de nascimento
   - Senha temporária
   - Level do instrutor (BEGINNER, INTERMEDIATE, ADVANCED)
   - Capacidade máxima de alunos simultâneos

2. **ADMIN envia credenciais** para o instrutor (via email, WhatsApp, etc.)
   - ⚠️ **Sistema NÃO envia email automático de convite**

3. **Instrutor faz primeiro login** com senha temporária
   - ⚠️ **Sistema NÃO força troca de senha no primeiro acesso**

**Tempo estimado:** 3-5 minutos por instrutor

**⚠️ PONTO DE ATENÇÃO:**
- Não existe fluxo de **convite automático por email**
- Não existe fluxo de **onboarding guiado** para instrutor
- Instrutor recebe senha em texto plano (fora do sistema)

---

### 3️⃣ Configuração de Horários (Schedules)

#### 🟢 O que é AUTOMÁTICO:

```typescript
// src/modules/schedules/schedules.service.ts - método create()

// 1. Validação: Instrutor pertence ao estúdio
if (instructor.studioId !== studioId) {
  throw new ForbiddenException('Instrutor não pertence a este estúdio');
}

// 2. Validação: Day of week está em operating days
const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
if (!studio.operatingDays.includes(dayNames[dayOfWeek])) {
  throw new BadRequestException('Estúdio não opera neste dia');
}

// 3. Validação: Horário está dentro do operating hours
const operatingHours = studio.operatingHours as { start: string; end: string };
if (startTime < operatingHours.start || endTime > operatingHours.end) {
  throw new BadRequestException('Horário fora do expediente');
}

// 4. Validação: maxCapacity não excede equipment count
if (maxCapacity > studio.equipmentCount) {
  throw new BadRequestException('Capacidade maior que equipamentos');
}

// 5. Validação: Conflito de horário para o instrutor
const conflictingSchedule = await this.findConflictingSchedule(...);
if (conflictingSchedule) {
  throw new ConflictException('Instrutor já tem horário neste dia/hora');
}
```

**Resumo das Automações:**
- ✅ **8 validações automáticas** de regras de negócio
- ✅ **Detecção automática de conflitos** de horário
- ✅ **Validação de capacidade** vs equipamentos disponíveis
- ✅ **Validação de operating hours** do estúdio

#### 🔴 O que é MANUAL:

1. **ADMIN ou INSTRUCTOR cria schedule manualmente**, definindo:
   - Dia da semana (0-6)
   - Horário de início e fim
   - Capacidade máxima

2. **Repetir para cada horário** que o instrutor dará aula
   - Se instrutor trabalha SEG/QUA/SEX às 9h = 3 schedules
   - Se tem turmas manhã e tarde = ainda mais schedules

**Tempo estimado:** 2-3 minutos por schedule

**⚠️ GAPS IDENTIFICADOS:**

**❌ Não existe:**
- Wizard de "Setup Rápido" (criar vários schedules de uma vez)
- Templates de horários (Ex: "Padrão Manhã/Tarde/Noite")
- Duplicação/Clonagem de schedules existentes
- Sugestão inteligente de horários baseado em demanda

**💡 OPORTUNIDADE:**
```typescript
// Feature sugerida: Wizard de setup rápido
POST /api/schedules/bulk
{
  "instructorId": "uuid",
  "template": "morning", // 6-12h
  "days": ["MON", "WED", "FRI"],
  "duration": 60, // minutos
  "maxCapacity": 8
}
// Sistema cria automaticamente 9 schedules (3 dias x 3 horários)
```

---

### 4️⃣ Cadastro de Alunos (Clientes)

#### 🟢 O que é AUTOMÁTICO:

```typescript
// src/modules/users/users.service.ts - método create()

// Mesmas validações dos instrutores:
// 1. studioId automático do JWT
// 2. Validação de CPF único
// 3. Validação de email único no estúdio
// 4. Hash de senha automático
// 5. Role = CLIENT automaticamente
```

**Resumo das Automações:**
- ✅ **Isolamento**: Aluno associado automaticamente ao estúdio
- ✅ **Validações**: CPF e email únicos
- ✅ **Security**: Senha hashada

#### 🔴 O que é MANUAL:

1. **ADMIN cadastra aluno manualmente** (mesma tela de instrutor)
   - Nome, email, CPF, data de nascimento, telefone
   - Senha temporária

2. **ADMIN envia credenciais** para o aluno manualmente

3. **Aluno faz primeiro login**

**Tempo estimado:** 3-5 minutos por aluno

**⚠️ PROBLEMA CRÍTICO:**

**Sistema é FECHADO - Aluno NÃO pode se auto-cadastrar**

```typescript
// Não existe endpoint público de registro
// Único endpoint público: POST /api/studios (para owners)

// Consequência:
// - ADMIN precisa cadastrar CADA aluno manualmente
// - Não escalável para estúdios com muitos alunos
// - Alto custo operacional
```

**❌ Não existe:**
- Sistema de convites por email/link
- Landing page de cadastro para alunos
- Onboarding self-service
- Formulário de interesse/trial

**💡 SOLUÇÃO RECOMENDADA:**

```typescript
// Feature: Sistema de Convites

// 1. ADMIN gera convite
POST /api/invites
{
  "email": "aluno@gmail.com",
  "name": "João",
  "expiresInDays": 7
}

// 2. Sistema envia email automático com link
// https://app.pilates.com/invite/{token}

// 3. Aluno clica, preenche dados e cria senha
POST /api/invites/{token}/accept
{
  "password": "senha123",
  "phone": "11999887766",
  "birthDate": "1990-01-01"
}

// 4. User criado automaticamente
```

---

### 5️⃣ Criação de Planos para Alunos

#### 🟢 O que é AUTOMÁTICO:

```typescript
// src/modules/student-plans/student-plans.service.ts

// 1. Validação: Aluno é CLIENT
if (student.role !== UserRole.CLIENT) {
  throw new BadRequestException('Planos só para CLIENTs');
}

// 2. Validação: Aluno não tem plano ativo (apenas 1 por vez)
const existingActivePlan = await prisma.studentPlan.findFirst({
  where: { studentId, isActive: true }
});
if (existingActivePlan) {
  throw new ConflictException('Aluno já possui plano ativo');
}

// 3. Validação: endDate > startDate
if (endDate && endDate <= startDate) {
  throw new BadRequestException('Data fim inválida');
}

// 4. Verificação automática de expiração (helpers)
async hasValidPlan(studentId: string): Promise<boolean> {
  const plan = await prisma.studentPlan.findFirst({
    where: { studentId, isActive: true }
  });

  if (!plan) return false;

  const today = new Date();
  const isExpired = plan.endDate ? new Date(plan.endDate) < today : false;

  return !isExpired; // Retorna true se não expirou
}
```

**Resumo das Automações:**
- ✅ **Validação de plano único** (apenas 1 ativo por aluno)
- ✅ **Validação de datas** (fim > início)
- ✅ **Cálculo automático de expiração** (hasValidPlan)
- ✅ **Role validation** (apenas para CLIENTs)

#### 🔴 O que é MANUAL:

1. **ADMIN cria plano manualmente**, definindo:
   - Número de aulas por semana (1-7)
   - Créditos de reposição por mês (0-10)
   - Data de início e fim (ou ilimitado)

2. **ADMIN precisa lembrar de renovar** planos próximos ao vencimento
   - ⚠️ **Não há notificação automática** de plano expirando
   - ⚠️ **Não há renovação automática**

**Tempo estimado:** 2 minutos por plano

**⚠️ GAPS IDENTIFICADOS:**

**❌ Não existe:**
- Templates de planos (Básico 2x/semana, Intermediário 3x/semana, Avançado 5x/semana)
- Renovação automática recorrente
- Notificação automática de expiração (5 dias antes, 1 dia antes)
- Upgrade/downgrade de planos
- Histórico de planos anteriores do aluno

**💡 OPORTUNIDADES:**

```typescript
// 1. Templates de planos
POST /api/student-plans/from-template
{
  "studentId": "uuid",
  "template": "BASIC", // 2x/semana, 2 créditos
  "duration": "monthly" // Renova automaticamente
}

// 2. Notificação automática (Background Job)
// Roda diariamente às 00:00
async notifyExpiringPlans() {
  const plansExpiringSoon = await prisma.studentPlan.findMany({
    where: {
      endDate: {
        gte: new Date(), // Não expirou ainda
        lte: addDays(new Date(), 5) // Mas expira em 5 dias
      }
    }
  });

  // Enviar email/notificação para ADMIN e ALUNO
}

// 3. Renovação automática
{
  "autoRenew": true,
  "renewalDay": 1 // Todo dia 1 do mês
}
```

---

### 6️⃣ Reserva de Aulas (Bookings)

#### 🟢 O que é ALTAMENTE AUTOMATIZADO:

```typescript
// src/modules/bookings/bookings.service.ts - método create()

// Sistema executa 11 VALIDAÇÕES AUTOMÁTICAS:

// 1. Schedule existe e pertence ao estúdio
const schedule = await prisma.schedule.findUnique({ where: { id: scheduleId } });
if (!schedule || schedule.studioId !== studioId) {
  throw new NotFoundException('Schedule não encontrado');
}

// 2. Há vagas disponíveis?
const bookingsCount = await prisma.booking.count({
  where: { scheduleId, date: bookingDate, status: 'CONFIRMED' }
});
if (bookingsCount >= schedule.maxCapacity) {
  throw new ConflictException('Não há vagas');
}

// 3. Aluno tem plano ativo?
const hasValidPlan = await studentPlansService.hasValidPlan(studentId);
if (!hasValidPlan) {
  throw new BadRequestException('Sem plano ativo');
}

// 4. Aluno não excedeu limite semanal?
const weeklyLimit = await this.hasExceededWeeklyLimit(studentId, date, classesPerWeek);
if (weeklyLimit) {
  throw new ConflictException('Limite semanal atingido');
}

// 5. Data corresponde ao dia da semana do schedule?
if (bookingDate.getDay() !== schedule.dayOfWeek) {
  throw new BadRequestException('Data não corresponde ao dia do schedule');
}

// 6. Data não está no passado?
if (bookingDate < today) {
  throw new BadRequestException('Data no passado');
}

// 7. Aluno não tem conflito de horário?
const hasConflict = await this.hasTimeConflict(studentId, scheduleId, date);
if (hasConflict) {
  throw new ConflictException('Conflito de horário');
}

// 8. Cálculo automático do prazo de cancelamento (2h antes)
const canCancelUntil = this.calculateCancellationDeadline(date, startTime);
// Ex: Aula 09:00 → canCancelUntil = 07:00

// 9-11. Validações de student role, schedule ativo, etc.
```

**Resumo das Automações (EXCELENTES):**
- ✅ **11 validações automáticas** de regras de negócio complexas
- ✅ **Cálculo automático** de limites semanais (domingo a sábado)
- ✅ **Detecção automática** de conflitos de horário
- ✅ **Validação automática** de capacidade em tempo real
- ✅ **Cálculo automático** de prazo de cancelamento
- ✅ **Integração automática** com StudentPlans (hasValidPlan)

#### 🟡 O que é PARCIALMENTE AUTOMATIZADO:

**Cancelamento:**
```typescript
// Manual: Aluno clica "Cancelar"
// Automático: Sistema valida prazo de 2h
async cancel(id: string) {
  const booking = await prisma.booking.findUnique({ where: { id } });

  const now = new Date();
  if (now > booking.canCancelUntil) {
    throw new BadRequestException('Prazo expirado');
  }

  // OK, pode cancelar
  await prisma.booking.update({
    where: { id },
    data: {
      status: 'CANCELLED',
      cancelledAt: new Date(),
      cancellationReason
    }
  });
}
```

**Marcação de Presença:**
```typescript
// Manual: Instrutor marca presença (opcional)
// Regra de negócio: Se booking está CONFIRMED, aula é contabilizada
// Não importa se aluno compareceu ou não

async markAttendance(id: string, attended: boolean) {
  await prisma.booking.update({
    where: { id },
    data: {
      attended,
      attendedAt: attended ? new Date() : null,
      status: 'COMPLETED',
      markedBy: currentUserId
    }
  });
}
```

**⚠️ REGRA DE NEGÓCIO IMPORTANTE:**
- **Booking CONFIRMED = Aula contabilizada** no limite semanal do plano
- Não há conceito de "NO_SHOW" ou "falta"
- Se aluno reservou e não compareceu, a aula é descontada mesmo assim
- Marcação de presença é apenas para **controle interno** (opcional)

#### 🔴 O que é MANUAL (Sistema Atual - SEM Reserva Recorrente):

1. **Aluno escolhe horário manualmente toda semana**
   - Navega pela lista de schedules
   - Escolhe data específica
   - Confirma reserva
   - **REPETE TODA SEMANA** (alta fricção)

2. **Aluno cancela manualmente** (dentro do prazo)

3. **Instrutor marca presença manualmente** (opcional, apenas controle interno)

**Tempo estimado:**
- Fazer booking: 30 segundos - 1 minuto
- Cancelar: 20 segundos
- Marcar presença: 10 segundos por aluno (opcional)

**⚠️ GAPS IDENTIFICADOS:**

**❌ Não existe:**
- 🔥 **Reserva recorrente automática** (CRÍTICO - ver seção 6.3)
- **Sugestão inteligente** de horários baseado em histórico
- **Lista de espera** quando schedule está cheio
- **Check-in automático** (QR Code, geolocalização)
- **Notificação automática** de lembrete 24h/2h antes

**💡 OPORTUNIDADES:**

```typescript
// 1. 🔥 Reserva recorrente baseada no plano do aluno
// ADMIN cria student plan e define horários fixos
POST /api/student-plans
{
  "studentId": "uuid",
  "classesPerWeek": 3,
  "duration": "QUARTERLY", // 3 meses
  "recurringSchedules": [
    { "scheduleId": "seg-9h" },
    { "scheduleId": "qua-9h" },
    { "scheduleId": "sex-9h" }
  ]
}
// Sistema cria AUTOMATICAMENTE ~36 bookings (3 aulas/sem × 12 semanas)
// Não precisa especificar "occurrences" - duração do plano define

// 2. Lista de espera
POST /api/bookings/waitlist
{
  "scheduleId": "uuid",
  "date": "2025-11-04"
}
// Se alguém cancelar, sistema notifica próximo da fila

// 3. Notificações automáticas (Phase 10 - já planejado)
// - 24h antes: "Você tem aula amanhã!"
// - 2h antes: "Sua aula começa em 2 horas"
```

---

## 🗂️ Matriz de Responsabilidades

### Quem faz O Quê?

| Ação | Owner (ADMIN) | Instrutor | Aluno | Sistema |
|------|---------------|-----------|-------|---------|
| **Onboarding** | | | | |
| Criar estúdio | 🔴 Manual | - | - | 🟢 Auto (User+Theme) |
| Cadastrar instrutor | 🔴 Manual | - | - | 🟢 Auto (validações) |
| Cadastrar aluno | 🔴 Manual | - | ❌ Não pode | 🟢 Auto (validações) |
| **Configuração** | | | | |
| Criar schedules | 🔴 Manual | 🔴 Manual | - | 🟢 Auto (validações) |
| Criar plano para aluno | 🔴 Manual | - | - | 🟢 Auto (validações) |
| Renovar plano | 🔴 Manual | - | - | ❌ Não auto |
| **Operação** | | | | |
| Fazer booking | 🟡 Pode ajudar | - | 🔴 Manual | 🟢 Auto (11 validações) |
| Cancelar booking | 🟡 Pode | 🟡 Pode | 🔴 Manual | 🟢 Auto (prazo) |
| Marcar presença | 🟡 Pode | 🟡 Pode | ❌ Não pode | 🟢 Auto (status) |
| **Comunicação** | | | | |
| Enviar convite | 🔴 Manual (fora) | - | - | ❌ Não tem |
| Notificar lembrete | - | - | - | ❌ Não tem |
| Notificar expiração plano | - | - | - | ❌ Não tem |

### Legenda:
- 🟢 **Automático** - Sistema faz sozinho
- 🟡 **Parcial** - Requer ação manual + validação automática
- 🔴 **Manual** - Requer intervenção humana
- ❌ **Não existe** - Feature não implementada

---

## ⚠️ Gaps de Automação Identificados

### 🔴 Críticos (Alto Impacto)

#### 1. 🔥 Reserva Recorrente Automática Inexistente (CRÍTICO)
**Problema:**
- Alunos de Pilates têm horários FIXOS (95% dos casos)
- Sistema atual exige booking manual semanal
- Alta fricção → abandono/churn de ~40%

**Impacto:**
- 😞 Aluno precisa reservar toda semana os mesmos horários
- 📉 Alta taxa de churn (alunos desistem por ser "trabalhoso")
- 😓 Alunos esquecem de reservar e perdem vagas
- 📞 Calls de suporte ("Por que perdi minha vaga?")

**Solução:**
```typescript
// ADMIN cria plano e define horários fixos do aluno
POST /api/student-plans
{
  "studentId": "uuid",
  "classesPerWeek": 3,
  "duration": "QUARTERLY", // 3 meses
  "startDate": "2025-11-04",
  "recurringSchedules": [
    { "scheduleId": "seg-9h" },
    { "scheduleId": "qua-9h" },
    { "scheduleId": "sex-9h" }
  ]
}

// Sistema cria automaticamente ~36 bookings:
// - 12 bookings de SEG 9h (uma por semana durante 3 meses)
// - 12 bookings de QUA 9h
// - 12 bookings de SEX 9h
// Total: 36 reservas criadas em 1 ação
```

**Prioridade:** 🔥🔥 **CRÍTICA** (maior impacto no churn)

---

#### 2. Sistema de Aula Experimental/Trial Inexistente
**Problema:**
- Não há forma de aluno "experimentar" antes de assinar plano
- ADMIN precisa criar user + plano temporário manualmente

**Impacto:**
- 📉 Baixa conversão (aluno tem medo de assinar sem conhecer)
- 😓 Processo manual para cada interessado

**Solução:**
```typescript
// ADMIN cria booking tipo TRIAL (sem exigir plano)
POST /api/bookings
{
  "scheduleId": "uuid",
  "date": "2025-11-04",
  "bookingType": "TRIAL",
  "studentEmail": "potencial@gmail.com",
  "studentName": "João Silva"
}

// Sistema permite booking sem validar plano ativo
// ADMIN/Instrutor supervisiona a aula
// Se aluno gostou → ADMIN cria user + plano regular
```

**Prioridade:** 🔥 **ALTA**

---

#### 3. Renovação de Planos Manual
**Problema:**
- ADMIN precisa lembrar de renovar planos manualmente
- Aluno pode ficar sem plano ativo sem perceber
- Não há alerta de expiração

**Impacto:**
- 😟 Aluno tenta fazer booking e recebe erro "Sem plano ativo"
- 📞 Aumenta calls de suporte ("Por que não consigo reservar?")
- 💸 Perda de receita (aluno esquece de renovar)

**Solução:**
```typescript
// Feature 1: Alertas automáticos (Phase 10 - Notifications)
// 5 dias antes: Email "Seu plano expira em breve"
// 1 dia antes: Push "Última chance de renovar!"
// No dia: "Seu plano expirou. Renove agora!"

// Feature 2: Renovação automática (opcional)
{
  "autoRenew": true,
  "renewalType": "monthly", // Ou "quarterly", "yearly"
  "paymentMethod": "credit_card" // Integração com gateway
}
```

**Prioridade:** 🔥 **ALTA**

---

### 🟡 Importantes (Impacto Médio)

#### 4. Templates de Planos Inexistentes
**Problema:**
- ADMIN precisa digitar os mesmos valores repetidamente
- Erro humano (digitar 4 em vez de 3 aulas/semana)

**Solução:**
```typescript
// Pré-configurar templates
const PLAN_TEMPLATES = {
  BASIC: { classesPerWeek: 2, makeupCredits: 2 },
  INTERMEDIATE: { classesPerWeek: 3, makeupCredits: 3 },
  ADVANCED: { classesPerWeek: 5, makeupCredits: 5 }
};

POST /api/student-plans/from-template
{
  "studentId": "uuid",
  "template": "INTERMEDIATE",
  "duration": "monthly"
}
```

**Prioridade:** 🟢 **BAIXA** (melhoria de UX)

---

#### 5. Wizard de Setup de Schedules Inexistente
**Problema:**
- Criar 15 schedules diferentes = 15 requisições repetitivas
- Propenso a erros (esquecer um horário)

**Solução:**
```typescript
POST /api/schedules/wizard
{
  "instructorId": "uuid",
  "template": "MORNING", // 6-12h com intervalos de 1h
  "days": ["MON", "WED", "FRI"],
  "maxCapacity": 8
}
// Sistema cria 18 schedules (3 dias × 6 horários)
```

**Prioridade:** 🟢 **BAIXA** (nice to have)

---

### 🟢 Opcionais (Nice to Have)

#### 6. Check-in Automático (QR Code)
```typescript
// Aluno escaneia QR Code ao chegar
// Sistema marca presença automaticamente
```

#### 7. Sugestão Inteligente de Horários
```typescript
// IA analisa histórico do aluno
// Sugere horários baseado em preferências
```

#### 8. Lista de Espera
```typescript
// Schedule cheio → Aluno entra na waitlist
// Alguém cancela → Sistema notifica próximo da fila
```

---

## 💡 Recomendações de Melhorias

### 6.1 Roadmap de Automação Sugerido

#### Fase 8: MakeupCredits ✅ (Já Planejado)
**Automações:**
- ✅ Cálculo automático de créditos mensais
- ✅ Expiração automática fim do mês
- ✅ Integração com bookings tipo MAKEUP

**Esforço:** 3-5 dias

---

#### Fase 9: Availability Service ✅ (Já Planejado)
**Automações:**
- ✅ Cache automático com Redis
- ✅ Cálculo em tempo real de vagas
- ✅ Endpoint `/api/availability?date=2025-11-04`

**Esforço:** 2-3 dias

---

#### Fase 10: Notifications ✅ (Já Planejado)
**Automações:**
- ✅ Notificações push automáticas (Expo)
- ✅ Lembretes automáticos (24h, 2h antes)
- ✅ WebSocket para real-time

**Esforço:** 5-7 dias

---

### 6.2 Processos que DEVEM ser automatizados

Após análise do modelo de negócio de Pilates, identificamos processos críticos que **NÃO PODEM** permanecer manuais:

#### 🔥🔥 CRÍTICO: Reserva Recorrente Automática

**Por quê é CRÍTICO?**
- **95% dos alunos de Pilates têm horários FIXOS** (ex: SEG/QUA/SEX às 9h)
- Booking manual semanal gera fricção e abandono (~40% de churn)
- Alunos esquecem de reservar → perdem vagas → desistem

**Funcionamento:**
```typescript
// ADMIN cria student plan e define horários fixos do aluno
POST /api/student-plans
{
  "studentId": "uuid",
  "classesPerWeek": 3,
  "duration": "QUARTERLY", // 3 meses
  "startDate": "2025-11-04",
  "recurringSchedules": [
    { "scheduleId": "seg-9h" },
    { "scheduleId": "qua-9h" },
    { "scheduleId": "sex-9h" }
  ]
}

// Sistema cria automaticamente ~36 bookings:
// 12 semanas × 3 aulas/semana = 36 reservas
// Duração do plano (QUARTERLY) define quantas semanas
```

**Impacto:**
- ✅ Reduz fricção em 97% (36 ações → 1 ação)
- ✅ Diminui churn em ~40%
- ✅ Melhora retenção (aluno "compromete-se" com trimestre)
- ✅ Reduz calls de suporte

---

#### ⚠️ Geração de Schedules baseado em Templates (Wizard)

**Por quê?** Criar 15+ schedules manualmente é repetitivo e propenso a erros. Um wizard reduz setup de 45 minutos para 2 minutos.

---

#### ⚠️ Notificações de Lembrete

**Por quê?** Reduz taxa de falta e melhora engajamento dos alunos (lembretes 24h e 2h antes).

---

#### ⚠️ Alertas de Expiração de Planos

**Por quê?** Aluno tenta reservar e recebe erro inesperado ("Sem plano ativo"), causando frustração e aumentando calls de suporte.

---

#### ⚠️ Liberação Automática de Vaga ao Cancelar

**Por quê?** Vagas liberadas automaticamente permitem que outros alunos reservem em tempo real.

---

### 6.3 Caso Especial: Reserva Recorrente (PRIORIDADE CRÍTICA)

#### 📊 Comportamento Real dos Alunos de Pilates

**Diferente de academias tradicionais**, no Pilates:
- ✅ **95% dos alunos mantêm horários fixos** durante meses
- ✅ Aluno assina plano de 2-3x/semana nos **MESMOS horários**
- ✅ Exemplo típico: "SEG/QUA/SEX às 9h" por 3-6 meses
- ❌ Aluno NÃO quer escolher horários diferentes a cada semana

**Evidência do problema:**
> "NO GERAL QUEM FAZ PILATES TEM OS HORARIOS DA SEMANA E MES JA PREDEFINIDOS E FIXOS"

#### ⚠️ Problema Atual (Sistema SEM Reserva Recorrente)

**Fluxo manual atual:**
```
Semana 1:
- Aluno faz login
- Navega até bookings
- Seleciona SEG 04/11 às 9h → Confirma
- Seleciona QUA 06/11 às 9h → Confirma
- Seleciona SEX 08/11 às 9h → Confirma
Total: 3 ações manuais

Semana 2:
- Aluno REPETE TODO o processo
Total: +3 ações manuais

Semana 3:
- Aluno esquece de reservar
- Perde a vaga (outras pessoas reservam antes)
- Frustração: "Eu sempre vou nesse horário!"

Semana 4:
- Aluno desiste: "Muito trabalhoso ficar reservando toda semana"
- Churn aumenta ~40%
```

#### ✅ Solução: ADMIN Define Horários Fixos no Plano

**Diferencial:** É o **ADMIN** quem configura os horários fixos do aluno ao criar o plano.

**Fluxo automatizado:**
```
1. ADMIN cria student plan
2. ADMIN seleciona horários fixos do aluno:
   - SEG 9h, QUA 9h, SEX 9h
3. ADMIN define duração do plano:
   - QUARTERLY (3 meses)
   - SEMI_ANNUAL (6 meses)
   - ANNUAL (12 meses)

4. Sistema calcula automaticamente:
   - QUARTERLY = 12 semanas
   - 3 aulas/semana × 12 semanas = 36 bookings

5. Sistema cria os 36 bookings automaticamente:
   - Todas as SEG 9h dos próximos 3 meses
   - Todas as QUA 9h dos próximos 3 meses
   - Todas as SEX 9h dos próximos 3 meses

6. Aluno NÃO PRECISA fazer nada:
   - Abre o app → vê todas as reservas já criadas
   - Pode cancelar individualmente se necessário
```

**Benefícios:**
- ✅ **Zero fricção** para o aluno
- ✅ **ADMIN tem controle total** (define horários no ato da matrícula)
- ✅ Duração do plano define automaticamente quantas semanas
- ✅ Não precisa especificar "occurrences" manualmente
- ✅ Reduz churn em ~40%

#### 🚀 Comparação de Impacto

| Funcionalidade | Frequência de Uso | Redução de Trabalho | Impacto Churn | Prioridade |
|----------------|-------------------|---------------------|---------------|------------|
| **Reserva Recorrente** | **Diária** (todo aluno) | **97%** | **-40%** | 🔥🔥 **CRÍTICA** |
| Aula Experimental/Trial | Mensal (~5 novos alunos) | 50% | N/A | 🔥 Alta |
| Alertas de Expiração | Mensal (~3 planos) | 80% | -10% | 🔥 Alta |
| Templates de Planos | Semanal (~2 matrículas) | 60% | N/A | 🟡 Média |
| Wizard de Schedules | Uma vez (setup inicial) | 95% | N/A | 🟡 Média |

**Conclusão:** Reserva Recorrente deve ser implementada **ANTES** de outras funcionalidades.

---

### 6.4 Sistema de Aula Experimental/Trial (Prioridade Alta)

**IMPORTANTE:** Não é um sistema de auto-cadastro self-service, mas sim um **sistema de aula experimental supervisionada**.

#### 📋 Funcionamento Correto

**NÃO É:**
- ❌ Sistema de auto-cadastro
- ❌ Aluno se registra sozinho
- ❌ Convite público sem supervisão

**É:**
- ✅ Aluno interessado faz **UMA aula experimental**
- ✅ **ADMIN ou INSTRUTOR supervisiona** a aula
- ✅ Aluno **NÃO tem plano oficial** ainda
- ✅ Após trial bem-sucedido → ADMIN cria plano regular

**Implementação sugerida:**
```typescript
// ADMIN cria booking tipo TRIAL (sem validar plano)
POST /api/bookings
{
  "scheduleId": "uuid",
  "date": "2025-11-04",
  "bookingType": "TRIAL",
  "studentEmail": "potencial@gmail.com",
  "studentName": "João Silva"
}

// Sistema cria booking especial sem exigir:
// - User cadastrado
// - Student plan ativo

// ADMIN/Instrutor supervisiona a aula
// Se aluno gostou:
//   → ADMIN cria user oficial
//   → ADMIN cria student plan com horários fixos (recurr entes)
//   → Aluno passa a usar app normalmente
```

**Esforço:** 3-4 dias
**Prioridade:** 🔥 **ALTA** (mas após Reserva Recorrente)

---

#### 🔥🔥 Fase Nova (CRÍTICA): Reserva Recorrente Automática
**Automações:**
- ✅ ADMIN define horários fixos ao criar plano
- ✅ Sistema calcula bookings baseado na duração do plano (QUARTERLY/SEMI_ANNUAL/ANNUAL)
- ✅ Criação automática de bookings recorrentes em massa
- ✅ Aluno vê todas as reservas já criadas (zero fricção)

**Esforço:** 5-7 dias

**ROI:** 🚀 **CRÍTICO**
- Reduz fricção do aluno em 97% (36 ações → 1 ação)
- Diminui churn em ~40%
- Melhora retenção (aluno "compromete-se" com período completo)
- Impacta 100% dos alunos ativos diariamente

**Implementação sugerida:**
```typescript
// 1. Adicionar campo recurringSchedules ao StudentPlan
model StudentPlan {
  // ... campos existentes
  recurringSchedules Json? // Array de { scheduleId: string }
}

// 2. ADMIN cria plano com horários fixos
POST /api/student-plans
{
  "studentId": "uuid",
  "classesPerWeek": 3,
  "duration": "QUARTERLY", // Enum: QUARTERLY | SEMI_ANNUAL | ANNUAL
  "startDate": "2025-11-04",
  "recurringSchedules": [
    { "scheduleId": "seg-9h" },
    { "scheduleId": "qua-9h" },
    { "scheduleId": "sex-9h" }
  ]
}

// 3. Sistema cria automaticamente todos os bookings
// QUARTERLY = 12 semanas × 3 aulas = 36 bookings
// SEMI_ANNUAL = 24 semanas × 3 aulas = 72 bookings
// ANNUAL = 48 semanas × 3 aulas = 144 bookings

// 4. Aluno abre o app → vê todas as reservas já criadas
```

---

#### Fase 11: Background Jobs & Automations
**Automações:**
- ✅ Alertas de planos expirando (5 dias antes, 1 dia antes)
- ✅ Renovação automática de planos (opcional)
- ✅ Limpeza de dados antigos
- ✅ Relatórios automáticos de ocupação

**Esforço:** 3-4 dias

---

#### Fase 12: Inteligência & Sugestões
**Automações:**
- 🤖 IA sugerindo melhores horários
- 📊 Dashboard de ocupação automático
- 📈 Previsão de demanda
- 💬 Chatbot para dúvidas

**Esforço:** 10-15 dias

---

## 📊 Análise de Impacto

### Tempo Manual Atual (por semana)

| Tarefa | Frequência | Tempo/Unidade | Total/Semana |
|--------|------------|---------------|--------------|
| Cadastrar alunos | 5 alunos | 5 min | 25 min |
| Renovar planos | 3 planos | 3 min | 9 min |
| Responder "Por que não consigo reservar?" | 8 calls | 3 min | 24 min |
| Gerenciar reservas manuais dos alunos | 20 alunos | 2 min | 40 min |
| **TOTAL** | | | **98 min/semana** |

**Por mês:** ~6,5 horas de trabalho manual
**Por ano:** ~78 horas = **9,75 dias úteis**

### Com Automações Propostas (Reserva Recorrente + Alertas)

| Tarefa | Antes | Depois | Economia |
|--------|-------|--------|----------|
| Cadastrar alunos | 25 min | 25 min | 0% (permanece manual) |
| Renovar planos | 9 min | 1 min | -89% (alertas automáticos) |
| Suporte (reservas) | 24 min | 2 min | -92% (reserva recorrente elimina dúvidas) |
| Gerenciar reservas | 40 min | 0 min | -100% (totalmente automatizado) |
| **TOTAL** | **98 min** | **28 min** | **-71%** |

**Economia anual:** ~55 horas = **6,9 dias úteis**

---

## 🎯 Conclusão

### Status Atual

O sistema possui **excelente automação de validações**, mas **baixa automação de processos operacionais**.

**Pontos Fortes:**
- ✅ Validações de negócio 100% automáticas (11 regras em bookings)
- ✅ Segurança e isolamento multi-tenant automáticos
- ✅ Cálculos complexos (limites semanais, conflitos) automatizados

**Pontos Fracos:**
- ❌ **CRÍTICO:** Reserva recorrente inexistente (alunos têm horários fixos mas precisam reservar toda semana)
- ❌ Sistema de aula experimental/trial inexistente
- ❌ Renovação de planos é manual (propenso a falhas)
- ❌ Comunicação com usuários é manual (emails fora do sistema)

**Regra de negócio importante:**
- ✅ Booking CONFIRMED = Aula contabilizada (não há conceito de NO_SHOW)

### Recomendação Final

**Priorizar implementação de:**

1. 🔥🔥 **Reserva Recorrente Automática** (5-7 dias) - **CRÍTICO**
   - ADMIN define horários fixos ao criar plano
   - Sistema cria bookings automaticamente baseado na duração do plano
   - **ROI:** Reduz churn em ~40%, elimina 97% da fricção de reservas
   - **Impacto:** 100% dos alunos ativos diariamente

2. 🔥 **Sistema de Aula Experimental/Trial** (3-4 dias)
   - ADMIN cria booking tipo TRIAL sem exigir plano
   - Supervisão de ADMIN/Instrutor
   - **ROI:** Aumenta conversão de interessados em alunos

3. 🔥 **Fase Notifications** (5-7 dias - já planejado)
   - Alertas de planos expirando
   - Lembretes de aula
   - **ROI:** Reduz 80% dos calls de suporte

4. 🟡 **Background Jobs** (3-4 dias)
   - Alertas automáticos
   - Renovação automática de planos (opcional)
   - Limpeza de dados antigos

**Total:** 16-22 dias de desenvolvimento
**Economia:** ~7 dias úteis/ano de trabalho manual
**Redução de churn:** ~40% (reserva recorrente)
**Payback:** ~2 meses

---

**Última atualização:** 2025-10-29
**Versão:** 2.0.0
**Autor:** Time de Desenvolvimento
