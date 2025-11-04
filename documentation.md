# 📘 Sistema Whitelabel de Agendamento para Estúdios de Pilates
## Documento de Requisitos e Arquitetura - MVP

> **Versão:** 1.0 | **Timeline:** 3-4 meses | **Plataforma Principal:** Mobile-first
> **Stack:** NestJS + React Native (Expo) + PostgreSQL + Socket.io

---

## 📋 Índice

1. [Visão Geral do Produto](#visão-geral-do-produto)
2. [Modelo de Negócio](#modelo-de-negócio)
3. [Funcionalidades Core](#funcionalidades-core)
4. [Arquitetura Técnica](#arquitetura-técnica)
5. [Modelagem de Dados](#modelagem-de-dados)
6. [Regras de Negócio Detalhadas](#regras-de-negócio-detalhadas)
7. [Sistema de Notificações](#sistema-de-notificações)
8. [Segurança e Multi-tenancy](#segurança-e-multi-tenancy)
9. [Stack Tecnológico](#stack-tecnológico)
10. [Roadmap e Priorização](#roadmap-e-priorização)
11. [Riscos e Mitigações](#riscos-e-mitigações)
12. [Edge Cases e Cenários Especiais](#edge-cases-e-cenários-especiais)

---

## 1. Visão Geral do Produto

### 🎯 Problema
Estúdios de pilates de pequeno e médio porte precisam gerenciar agendamentos de forma eficiente, considerando:
- Múltiplos instrutores com horários variados
- Diferentes planos de alunos (frequência semanal)
- Reposição de aulas canceladas
- Limite de aparelhos por horário
- Comunicação em tempo real

### 💡 Solução
Sistema whitelabel SaaS que permite que cada estúdio tenha sua própria identidade visual (logo, cores, fontes) e gerencie todo o fluxo de agendamentos, desde horários fixos até reposições, com notificações em tempo real.

### 🎨 Diferenciais
- **Multi-tenant isolado** - Cada estúdio é completamente independente
- **Whitelabel intermediário** - Personalização de logo, cores e fontes
- **Real-time** - Notificações instantâneas via WebSocket
- **Mobile-first** - Experiência otimizada para smartphone
- **Sistema inteligente de vagas** - Cálculo automático de disponibilidade

---

## 2. Modelo de Negócio

### 💰 Planos do Sistema (Freemium Fixo)

| Plano | Preço Sugerido | Limite de Alunos | Features |
|-------|----------------|------------------|----------|
| **Free** | R$ 0/mês | 20 alunos ativos | Funcionalidades básicas |
| **Starter** | R$ 97/mês | 50 alunos ativos | + Relatórios + Suporte prioritário |
| **Premium** | R$ 197/mês | 100 alunos ativos | + Analytics + Whitelabel completo |

### 📊 Métricas de Sucesso (KPIs)
- **Conversão Free → Starter:** >15%
- **Churn mensal:** <5%
- **Taxa de ocupação média:** >70%
- **NPS (Net Promoter Score):** >50
- **Tempo médio de onboarding:** <15 minutos

### 💳 Sistema de Pagamentos (Roadmap Futuro)
**Para MVP:** Sistema mock (sem cobrança real)
**Pós-MVP:** Integração com Stripe ou Mercado Pago

**Regras:**
- Trial de 14 dias em qualquer plano
- Cobrança mensal recorrente
- Downgrade imediato, Upgrade no próximo ciclo
- Inadimplência: suspensão após 3 dias (dados preservados por 30 dias)

---

## 3. Funcionalidades Core

### 🔥 FASE 1 - Core MVP (Mês 1-2)

#### 3.1 Cadastro e Onboarding de Estúdio

**Fluxo:**
1. Proprietário acessa landing page e clica em "Criar conta"
2. Preenche formulário inicial:
   - Nome do estúdio
   - CNPJ
   - Nome do proprietário(a)
   - CPF
   - Data de nascimento
   - Email (usado para login)
   - Senha (mínimo 8 caracteres)
   - Telefone/WhatsApp

3. Seleção de plano (Free/Starter/Premium)

4. Configuração operacional:
   - **Dias de atendimento:** Checkbox para cada dia da semana
   - **Horário de funcionamento:** Hora início e fim (ex: 08:00 - 20:00)
   - **Quantidade de aparelhos:** Número (usado para calcular vagas)
   - **Intervalo entre aulas:** 50min ou 60min (padrão: 60min)

5. Email de confirmação enviado

6. Redirecionamento para dashboard admin com tutorial

**Validações:**
- Email único no sistema (global)
- CNPJ único no sistema
- Slug gerado automaticamente: `nome-do-studio` (lowercase, sem acentos)
- Se slug já existe, adiciona sufixo numérico: `nome-do-studio-2`

#### 3.2 Gestão de Usuários (CRUD)

**Três tipos de usuário:**

**A) ADMIN/OWNER (Proprietário)**
- 1 por estúdio (quem fez cadastro inicial)
- Pode ser instrutor também (checkbox "Eu também dou aulas")
- Acesso total ao sistema

**B) INSTRUCTOR (Instrutor)**
- Cadastrado pelo admin
- Campos:
  - Nome, CPF, Data de nascimento, Email, Telefone
  - **Nível do profissional:** Iniciante / Intermediário / Avançado
  - ⚠️ **SIMPLIFICAÇÃO PARA MVP:** Nível é informativo apenas, não afeta cálculo de vagas
- Senha inicial: enviada por email ou definida no primeiro acesso
- Pode ver apenas sua própria agenda

**C) CLIENT (Aluno)**
- Cadastrado pelo admin
- Campos:
  - Nome, CPF, Data de nascimento, Email, Telefone
  - **Plano:** 1x, 2x, 3x ou 5x por semana
  - **Data de início do plano**
  - **Status:** Ativo / Inativo / Suspenso
- Senha inicial: enviada por email ou definida no primeiro acesso
- Pode ver apenas suas próprias aulas

**Matriz de Permissões:**

| Ação | ADMIN | INSTRUCTOR | CLIENT |
|------|-------|------------|--------|
| Criar/editar horários fixos | ✅ | ❌ | ❌ |
| Alocar alunos em horários | ✅ | ❌ | ❌ |
| Ver agenda completa | ✅ | ⚠️ Só sua | ⚠️ Só suas aulas |
| Cancelar aula (até 8h antes) | ✅ | ❌ | ✅ (só suas) |
| Solicitar reposição | ❌ | ❌ | ✅ |
| Confirmar presença | ✅ | ✅ (só suas aulas) | ❌ |
| Ver relatórios | ✅ | ❌ | ⚠️ Só histórico próprio |
| Editar tema/whitelabel | ✅ | ❌ | ❌ |

#### 3.3 Sistema de Horários Fixos (Schedules)

**O que é:** Grade semanal recorrente de horários de aula

**Como criar:**
1. Admin acessa "Horários Fixos"
2. Seleciona dia da semana
3. Seleciona horário inicial (ex: 09:00)
4. Sistema cria slot de 1h (09:00 - 10:00)
5. Admin seleciona instrutor(es) para aquele horário
6. Sistema calcula vagas disponíveis = quantidade de aparelhos
7. Horário fica ativo e disponível para agendamentos

**Exemplo de grade:**
```
SEGUNDA-FEIRA
09:00-10:00 | Instrutor: Maria Silva | Vagas: 8 | Ocupadas: 5 | Disponíveis: 3
10:00-11:00 | Instrutor: João Costa | Vagas: 8 | Ocupadas: 8 | Disponíveis: 0
14:00-15:00 | Instrutores: Maria + João | Vagas: 8 | Ocupadas: 6 | Disponíveis: 2
```

**Regras:**
- Horários são recorrentes (se criei seg 09h, vale para todas segundas)
- Admin pode desativar horário específico (ex: feriado)
- Admin pode alterar capacidade manualmente por horário
- Não é possível ter dois horários sobrepostos para o mesmo instrutor

#### 3.4 Sistema de Agendamento Fixo (Bookings)

**O que é:** Alocação de alunos em horários fixos semanais

**Como funciona:**
1. Admin acessa perfil do aluno
2. Clica em "Adicionar horário fixo"
3. Sistema mostra apenas horários com vagas disponíveis
4. Admin seleciona horário (ex: Seg 09:00)
5. Sistema valida:
   - ✅ Se ainda não atingiu limite do plano (ex: 3x por semana)
   - ✅ Se há vaga disponível
   - ✅ Se aluno já não tem outro horário no mesmo dia/hora
6. Agendamento criado e recorrente

**Validações importantes:**
- Se plano é 3x/semana, máximo 3 horários fixos
- Aluno não pode ter 2 horários no mesmo dia e horário
- Sistema bloqueia criação se plano do estúdio atingiu limite de alunos

**Após criar horários fixos:**
- Aluno vê no app seus horários da semana
- Instrutor vê lista de alunos nas suas aulas
- Admin vê ocupação em tempo real

#### 3.5 Sistema de Disponibilidade de Vagas (CRÍTICO)

**O coração do sistema: cálculo real-time de vagas**

**Lógica:**
```
vagas_disponiveis = capacidade_maxima - bookings_confirmados

Onde:
- capacidade_maxima = aparelhos do estúdio (ou override manual por horário)
- bookings_confirmados = agendamentos com status CONFIRMED ou MAKEUP
```

**Otimização:**
- Cache de 5 minutos
- Invalida ao criar/cancelar booking
- Query otimizada com índices

**API Endpoint:**
```
GET /availability?studio_id=123&date=2025-10-27
Response: {
  "2025-10-27": {
    "09:00": { "available": 3, "total": 8 },
    "10:00": { "available": 0, "total": 8 },
    "14:00": { "available": 5, "total": 8 }
  }
}
```

---

### ⚡ FASE 2 - Recursos Essenciais (Mês 2-3)

#### 3.6 Sistema de Cancelamento e Créditos de Reposição

**Regra Principal:** Cancelar até 8h antes da aula → Ganha 1 crédito de reposição

**Fluxo do Aluno:**
1. Aluno abre app, vai em "Minhas Aulas"
2. Vê lista de próximas aulas fixas
3. Clica em uma aula → "Cancelar esta aula"
4. Sistema valida:
   - ✅ Se falta mais de 8h para a aula
   - ✅ Se ainda não foi cancelada
5. Se OK:
   - Status da aula → `CANCELLED`
   - Cria 1 crédito de reposição para o aluno no mês vigente
   - Notifica admin via socket
   - Vaga volta para pool disponível

**Regras de Créditos:**
- **Limite:** Aluno pode cancelar no máximo X vezes por mês (X = aulas do plano)
  - Ex: Plano 3x/semana → máx. 3 cancelamentos/mês
- **Validade:** Créditos expiram no último dia do mês
- **Não acumula:** Créditos não usados não passam para próximo mês

**❌ Se tentar cancelar com menos de 8h:**
- Sistema retorna erro: "Não é possível cancelar com menos de 8h de antecedência"
- Aula conta como confirmada (mesmo que não compareça)

#### 3.7 Sistema de Reposição de Aulas (SIMPLIFICADO PARA MVP)

**O que é:** Uso de créditos para agendar aulas extras

**Fluxo:**
1. Aluno acessa "Reposição de Aulas"
2. Vê saldo: "Você tem 2 créditos disponíveis"
3. Sistema mostra lista de horários futuros COM VAGAS:
   ```
   TER 28/10 - 10:00  [Vaga disponível]
   QUA 29/10 - 14:00  [Vaga disponível]
   QUI 30/10 - 09:00  [SEM VAGAS]
   ```
4. Aluno clica em um horário → "Confirmar reposição"
5. Sistema cria booking tipo `MAKEUP` e desconta 1 crédito
6. **⚠️ SIMPLIFICAÇÃO MVP:** Sem janela de desistência (regra de 30min removida)
   - Se confirmar, compromisso é final
   - Para MVP, manter simples e educativo

**Regras:**
- Crédito só é descontado após confirmação
- Não pode agendar reposição no passado
- Não pode agendar se já tem horário fixo no mesmo dia/hora
- Sistema bloqueia se vaga foi preenchida por outro aluno (race condition)

**Notificações:**
- Admin recebe notificação: "João agendou reposição para Ter 28/10 10h"

#### 3.8 Sistema de Presença e Check-in

**O que é:** Confirmação de que aluno compareceu à aula

**Quem pode confirmar:**
- Admin (todas aulas)
- Instrutor (apenas suas aulas)

**Fluxo:**
1. Instrutor acessa "Minhas Aulas de Hoje"
2. Vê lista de alunos do horário
3. Marca presença de cada um:
   - ✅ Presente
   - ❌ Faltou (no-show)

**Status finais:**
- `COMPLETED` - Aluno compareceu
- `NO_SHOW` - Aluno não compareceu

**⚠️ Para MVP:** Sem penalidade por no-show (apenas registro)
**Pós-MVP:** Possível bloquear reposições após 3 no-shows no mês

---

### 🎨 FASE 3 - Polimento (Mês 3-4)

#### 3.9 Sistema de Temas (Whitelabel)

**Nível de customização:** Intermediário

**O que pode personalizar:**
- **Logo:** Upload de imagem (PNG/JPG, max 2MB)
- **Cores:**
  - Primária (ex: #3B82F6)
  - Secundária (ex: #10B981)
  - Accent (ex: #F59E0B)
- **Fontes:** Seleção de Google Fonts (lista pré-aprovada)
  - Heading Font (títulos)
  - Body Font (textos)

**Como funciona:**
1. Admin acessa "Personalização"
2. Faz upload do logo → salvos em S3/CloudFlare R2
3. Escolhe cores com color picker
4. Seleciona fontes de um dropdown
5. Preview em tempo real
6. Salva → aplica globalmente no app

**Mobile:**
- App baixa tema ao fazer login
- Cache local (AsyncStorage)
- Revalida a cada 24h

#### 3.10 Dashboard e Relatórios

**Dashboard Admin:**
- Total de alunos ativos
- Taxa de ocupação da semana
- Próximas aulas do dia
- Alertas (horários sem instrutor, vagas muito baixas)

**Relatórios básicos:**
1. **Relatório de Presença**
   - Filtro por período
   - Lista: Aluno, Total de aulas, Presenças, Faltas, Taxa
   - Exportar CSV

2. **Relatório de Ocupação**
   - Por dia da semana
   - Por horário
   - Média de ocupação %

3. **Histórico do Aluno**
   - Aluno vê suas últimas 30 aulas
   - Status: Presente, Faltou, Cancelou

#### 3.11 Sistema de Convites

**Para Instrutores e Alunos:**
1. Admin cadastra usuário com email
2. Sistema envia email: "Você foi convidado para [Nome do Estúdio]"
3. Link com token temporário
4. Usuário define senha e faz primeiro login
5. Tutorial rápido de boas-vindas

**Email inclui:**
- Nome do estúdio com logo
- Link de download do app
- Credenciais de acesso
- Próximos passos

---

## 4. Arquitetura Técnica

### 📊 Visão Geral da Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                     MOBILE APP (Expo)                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Aluno   │  │Instrutor │  │  Admin   │  │  Owner   │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
└───────┼─────────────┼─────────────┼─────────────┼──────────┘
        │             │             │             │
        └─────────────┴─────────────┴─────────────┘
                          │
                    HTTPS/REST API
                          │
        ┌─────────────────▼─────────────────┐
        │     BACKEND (NestJS)              │
        │  ┌─────────────────────────────┐  │
        │  │  Auth Module (JWT)          │  │
        │  │  Studios, Users, Schedules  │  │
        │  │  Bookings, Availability     │  │
        │  │  Notifications, Themes      │  │
        │  └─────────────────────────────┘  │
        │          │         │               │
        │          │         │ WebSocket     │
        │          │         └──────────┐    │
        └──────────┼────────────────────┼────┘
                   │                    │
        ┌──────────▼─────────┐  ┌───────▼────────┐
        │   POSTGRESQL 15    │  │   REDIS 7      │
        │                    │  │                │
        │ • Studios          │  │ • Cache vagas  │
        │ • Users            │  │ • Fila emails  │
        │ • Schedules        │  │ • Rate limit   │
        │ • Bookings         │  │ • Sessions     │
        │ • Credits          │  └────────────────┘
        │ • Notifications    │
        └────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              FLUXO CRÍTICO: DISPONIBILIDADE                 │
└─────────────────────────────────────────────────────────────┘

1. App solicita: GET /availability?date=2025-10-27
                          ↓
2. Backend verifica Redis: availability:studio1:2025-10-27
                          ↓
   ┌──────────────────────┴──────────────────────┐
   │ CACHE HIT?                                  │
   ├─────────────┬───────────────────────────────┤
   │ SIM         │ NÃO                           │
   │ Retorna     │ Query no PostgreSQL           │
   │ instantâneo │ Calcula vagas                 │
   │             │ Salva no Redis (TTL 5min)     │
   │             │ Retorna resultado             │
   └─────────────┴───────────────────────────────┘
                          ↓
3. Booking criado/cancelado → Invalida cache (DEL)
                          ↓
4. Próxima request → cache miss → recalcula
```

### 🏗️ Backend - NestJS

#### 4.1 Estrutura de Módulos

```
src/
├── modules/
│   ├── studios/                # Gestão de estúdios (multi-tenant)
│   │   ├── studios.controller.ts
│   │   ├── studios.service.ts
│   │   ├── studios.repository.ts
│   │   ├── entities/studio.entity.ts
│   │   └── dto/
│   │
│   ├── auth/                   # Autenticação JWT + Guards
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── strategies/jwt.strategy.ts
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts
│   │   │   ├── roles.guard.ts
│   │   │   └── tenant.guard.ts
│   │   └── decorators/
│   │       ├── current-user.decorator.ts
│   │       └── studio-id.decorator.ts
│   │
│   ├── users/                  # CRUD de usuários (Admin/Instructor/Client)
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── users.repository.ts
│   │   ├── entities/user.entity.ts
│   │   └── dto/
│   │
│   ├── plans/                  # Planos do estúdio e dos alunos
│   │   ├── studio-plans.service.ts
│   │   ├── student-plans.service.ts
│   │   ├── entities/
│   │   │   ├── studio-plan.entity.ts
│   │   │   └── student-plan.entity.ts
│   │   └── dto/
│   │
│   ├── schedules/              # Horários fixos semanais
│   │   ├── schedules.controller.ts
│   │   ├── schedules.service.ts
│   │   ├── schedules.repository.ts
│   │   ├── entities/schedule.entity.ts
│   │   └── dto/
│   │
│   ├── bookings/               # Agendamentos fixos e reposições
│   │   ├── bookings.controller.ts
│   │   ├── bookings.service.ts
│   │   ├── bookings.repository.ts
│   │   ├── entities/booking.entity.ts
│   │   └── dto/
│   │
│   ├── availability/           # Cálculo de vagas disponíveis (CORE)
│   │   ├── availability.service.ts
│   │   └── availability.cache.ts
│   │
│   ├── credits/                # Gestão de créditos de reposição
│   │   ├── credits.service.ts
│   │   ├── entities/makeup-credit.entity.ts
│   │   └── dto/
│   │
│   ├── notifications/          # Socket.io + Email Queue
│   │   ├── notifications.gateway.ts  (WebSocket)
│   │   ├── notifications.service.ts
│   │   ├── email.service.ts
│   │   ├── entities/notification.entity.ts
│   │   └── dto/
│   │
│   ├── themes/                 # Personalização whitelabel
│   │   ├── themes.controller.ts
│   │   ├── themes.service.ts
│   │   ├── entities/theme.entity.ts
│   │   └── storage.service.ts (S3/R2)
│   │
│   └── analytics/              # Relatórios e métricas
│       ├── analytics.controller.ts
│       ├── analytics.service.ts
│       └── dto/
│
├── common/                     # Utilitários compartilhados
│   ├── guards/
│   │   ├── tenant.guard.ts     # Valida studio_id
│   │   └── roles.guard.ts      # Valida ADMIN/INSTRUCTOR/CLIENT
│   ├── decorators/
│   │   ├── studio-id.decorator.ts
│   │   └── roles.decorator.ts
│   ├── filters/
│   │   └── http-exception.filter.ts
│   ├── interceptors/
│   │   ├── logging.interceptor.ts
│   │   └── transform.interceptor.ts
│   └── pipes/
│       └── validation.pipe.ts
│
├── config/                     # Configurações
│   ├── database.config.ts
│   ├── jwt.config.ts
│   ├── redis.config.ts
│   └── storage.config.ts
│
└── database/                   # Migrations e Seeds
    ├── migrations/
    └── seeds/
```

#### 4.2 Módulos Detalhados

**Studios Module**
- `POST /studios` - Cadastro inicial
- `GET /studios/:slug` - Info pública do estúdio
- `PATCH /studios/:id` - Atualizar configurações
- `GET /studios/:id/stats` - Estatísticas gerais

**Auth Module**
- `POST /auth/login` - Login (email + senha + studio_slug)
- `POST /auth/register` - Cadastro de estúdio
- `POST /auth/forgot-password` - Recuperação de senha
- `POST /auth/reset-password` - Reset com token
- **JWT Payload:** `{ userId, studioId, role }`

**Users Module**
- `POST /users` - Criar usuário (admin only)
- `GET /users` - Listar (filtrado por studio_id)
- `GET /users/:id` - Detalhes
- `PATCH /users/:id` - Atualizar
- `DELETE /users/:id` - Soft delete (is_active = false)

**Schedules Module**
- `POST /schedules` - Criar horário fixo
- `GET /schedules` - Listar (por dia/semana)
- `PATCH /schedules/:id` - Atualizar capacidade/instrutor
- `DELETE /schedules/:id` - Remover horário

**Bookings Module**
- `POST /bookings` - Criar agendamento fixo
- `GET /bookings` - Listar (filtros: aluno, instrutor, data)
- `PATCH /bookings/:id/cancel` - Cancelar aula
- `POST /bookings/makeup` - Agendar reposição
- `PATCH /bookings/:id/attendance` - Marcar presença

**Availability Module**
- `GET /availability` - Vagas disponíveis (cache)
- Métodos internos usados por outros serviços

**Notifications Module**
- WebSocket rooms por studio_id
- Eventos: `booking.created`, `booking.cancelled`, `slot.available`
- Email queue (BullMQ + Redis)

---

### 📱 Mobile - React Native (Expo)

#### 4.3 Estrutura de Pastas

```
mobile/
├── src/
│   ├── app/                    # Expo Router (file-based routing)
│   │   ├── (auth)/
│   │   │   ├── login.tsx
│   │   │   ├── studio-select.tsx
│   │   │   └── _layout.tsx
│   │   ├── (tabs)/             # Tab navigation (client)
│   │   │   ├── home.tsx
│   │   │   ├── schedule.tsx
│   │   │   ├── makeup.tsx
│   │   │   ├── profile.tsx
│   │   │   └── _layout.tsx
│   │   ├── (admin)/            # Admin stack
│   │   │   ├── dashboard.tsx
│   │   │   ├── users/
│   │   │   ├── schedules/
│   │   │   ├── theme.tsx
│   │   │   └── _layout.tsx
│   │   └── _layout.tsx
│   │
│   ├── components/             # Componentes reutilizáveis
│   │   ├── ui/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   └── Calendar.tsx
│   │   └── features/
│   │       ├── BookingCard.tsx
│   │       ├── ScheduleGrid.tsx
│   │       ├── WeekCalendar.tsx
│   │       └── AttendanceList.tsx
│   │
│   ├── services/               # API e WebSocket
│   │   ├── api.ts              # Axios instance + interceptors
│   │   ├── socket.ts           # Socket.io-client
│   │   └── endpoints/
│   │       ├── auth.ts
│   │       ├── bookings.ts
│   │       ├── schedules.ts
│   │       └── users.ts
│   │
│   ├── hooks/                  # Custom hooks
│   │   ├── useAuth.ts
│   │   ├── useSocket.ts
│   │   ├── useTheme.ts
│   │   ├── useNotifications.ts
│   │   └── queries/            # React Query hooks
│   │       ├── useBookings.ts
│   │       ├── useSchedules.ts
│   │       └── useAvailability.ts
│   │
│   ├── stores/                 # Zustand stores (client state)
│   │   ├── authStore.ts
│   │   └── themeStore.ts
│   │
│   ├── utils/
│   │   ├── date.ts
│   │   ├── validation.ts
│   │   └── formatters.ts
│   │
│   └── types/
│       ├── api.ts
│       └── models.ts
│
└── app.json                    # Expo config
```

#### 4.4 Principais Telas

**Aluno (CLIENT):**
1. **Login** - Email + Senha + Slug do estúdio
2. **Home** - Próximas aulas + Resumo de créditos
3. **Agenda** - Calendário com aulas fixas
4. **Reposição** - Lista de horários disponíveis
5. **Perfil** - Dados pessoais + Histórico

**Instrutor (INSTRUCTOR):**
1. **Home** - Aulas do dia
2. **Minhas Aulas** - Calendário semanal
3. **Presença** - Lista de alunos para marcar presença
4. **Perfil**

**Admin (ADMIN):**
1. **Dashboard** - Métricas e visão geral
2. **Agenda** - Visualização completa (dia/semana/mês)
3. **Usuários** - CRUD de instrutores e alunos
4. **Horários Fixos** - Gestão da grade semanal
5. **Personalização** - Whitelabel (logo, cores, fontes)
6. **Relatórios** - Presença, ocupação, etc.
7. **Perfil**

---

## 5. Modelagem de Dados

### 🗄️ Entidades e Relacionamentos

```typescript
// ==================== STUDIO ====================
Studio {
  id: UUID
  name: string (único globalmente? não)
  slug: string (único globalmente - ex: "pilates-centro")
  cnpj: string (único)
  owner_name: string
  owner_cpf: string
  owner_birth_date: date

  // Plano do estúdio
  plan: enum (FREE, STARTER, PREMIUM)
  max_students: number (20, 50, 100)
  trial_ends_at: timestamp (null se não trial)
  is_active: boolean

  // Operação
  operating_days: string[] (["MON", "TUE", "WED"...])
  operating_hours: json { start: "08:00", end: "20:00" }
  equipment_count: number (quantidade de aparelhos)
  class_duration: number (50 ou 60 minutos, default: 60)

  created_at: timestamp
  updated_at: timestamp
}

// Índices:
// - slug (unique)
// - cnpj (unique)
// - is_active


// ==================== USER ====================
User {
  id: UUID
  studio_id: UUID (FK → Studio)

  // Dados pessoais
  name: string
  email: string (único por estúdio? sim)
  cpf: string (único globalmente)
  birth_date: date
  phone: string

  // Auth
  password_hash: string
  role: enum (ADMIN, INSTRUCTOR, CLIENT)

  // Específico de INSTRUCTOR
  instructor_level: enum (BEGINNER, INTERMEDIATE, ADVANCED) (nullable)
  instructor_capacity: number (1, 2, 5) (nullable)

  // Status
  is_active: boolean
  invited_at: timestamp
  accepted_invite_at: timestamp

  created_at: timestamp
  updated_at: timestamp
}

// Índices:
// - studio_id, email (unique together)
// - studio_id, role, is_active (compound)
// - cpf (unique)


// ==================== STUDENT PLAN ====================
StudentPlan {
  id: UUID
  student_id: UUID (FK → User where role=CLIENT)
  studio_id: UUID (FK → Studio)

  // Plano
  classes_per_week: number (1, 2, 3, 5)
  makeup_credits_per_month: number (default: classes_per_week)

  // Vigência
  start_date: date
  end_date: date (nullable - se null, indeterminado)
  is_active: boolean

  created_at: timestamp
  updated_at: timestamp
}

// Índices:
// - student_id, is_active


// ==================== SCHEDULE ====================
Schedule {
  id: UUID
  studio_id: UUID (FK → Studio)

  // Definição do horário
  day_of_week: number (0=domingo, 1=segunda, ..., 6=sábado)
  start_time: time (ex: "09:00:00")
  end_time: time (ex: "10:00:00")

  // Instrutor
  instructor_id: UUID (FK → User where role=INSTRUCTOR)

  // Capacidade
  max_capacity: number (default: studio.equipment_count)
  // Admin pode sobrescrever manualmente

  // Status
  is_active: boolean

  created_at: timestamp
  updated_at: timestamp
}

// Índices:
// - studio_id, day_of_week, is_active (compound)
// - instructor_id


// ==================== BOOKING ====================
Booking {
  id: UUID
  studio_id: UUID (FK → Studio)
  schedule_id: UUID (FK → Schedule)
  student_id: UUID (FK → User where role=CLIENT)

  // Tipo e Status
  booking_type: enum (REGULAR, MAKEUP)
  status: enum (CONFIRMED, CANCELLED, COMPLETED, NO_SHOW)

  // Data específica da aula
  date: date (ex: "2025-10-27" - específica, não recorrente)

  // Cancelamento
  can_cancel_until: timestamp (data - 8 horas)
  cancelled_at: timestamp (nullable)
  cancellation_reason: text (nullable)

  // Presença
  attended: boolean (nullable - null = não marcado ainda)
  attended_at: timestamp (nullable)
  marked_by: UUID (FK → User - quem marcou presença)

  created_at: timestamp
  updated_at: timestamp
}

// Índices CRÍTICOS:
// - studio_id, date, status (compound) ← consultas de disponibilidade
// - student_id, date
// - schedule_id, date, status


// ==================== MAKEUP CREDIT ====================
MakeupCredit {
  id: UUID
  studio_id: UUID (FK → Studio)
  student_id: UUID (FK → User)

  // Créditos
  credits_available: number
  credits_used: number

  // Período
  month_year: string ("2025-10") (índice para buscar rápido)
  expires_at: date (último dia do mês)

  created_at: timestamp
  updated_at: timestamp
}

// Índices:
// - student_id, month_year (unique together)


// ==================== NOTIFICATION ====================
Notification {
  id: UUID
  studio_id: UUID (FK → Studio)
  user_id: UUID (FK → User)

  // Conteúdo
  type: enum (BOOKING_CREATED, BOOKING_CANCELLED, SLOT_AVAILABLE, REMINDER, ANNOUNCEMENT)
  title: string
  message: text

  // Dados adicionais (json)
  metadata: json {
    booking_id?: UUID
    schedule_id?: UUID
    date?: string
  }

  // Status
  read: boolean
  read_at: timestamp

  created_at: timestamp
}

// Índices:
// - user_id, read, created_at (compound - para buscar não lidas)


// ==================== THEME ====================
Theme {
  id: UUID
  studio_id: UUID (FK → Studio - one-to-one)

  // Logo
  logo_url: string (S3/R2 URL)

  // Cores (hex)
  primary_color: string (default: "#3B82F6")
  secondary_color: string (default: "#10B981")
  accent_color: string (default: "#F59E0B")

  // Fontes
  heading_font: string (default: "Inter")
  body_font: string (default: "Inter")
  font_url: string (Google Fonts URL)

  updated_at: timestamp
}

// Índices:
// - studio_id (unique)


// ==================== AUDIT LOG (Futuro) ====================
AuditLog {
  id: UUID
  studio_id: UUID
  user_id: UUID
  action: string (ex: "BOOKING_CREATED", "USER_DELETED")
  entity_type: string (ex: "Booking", "User")
  entity_id: UUID
  changes: json
  ip_address: string
  created_at: timestamp
}
```

### 🔗 Relacionamentos

```
Studio 1 → N User
Studio 1 → N Schedule
Studio 1 → N Booking
Studio 1 → 1 Theme

User (INSTRUCTOR) 1 → N Schedule
User (CLIENT) 1 → N Booking
User (CLIENT) 1 → N StudentPlan
User (CLIENT) 1 → N MakeupCredit

Schedule 1 → N Booking

StudentPlan N → 1 User (CLIENT)
```

---

## 6. Regras de Negócio Detalhadas

### 📜 RN-01: Limite de Alunos por Plano

```
Ao tentar cadastrar novo aluno:
1. Contar alunos ativos (is_active=true, role=CLIENT) do studio
2. Se count >= studio.max_students:
   → Retornar erro: "Limite de alunos atingido. Faça upgrade do plano."
3. Caso contrário: permitir cadastro
```

### 📜 RN-02: Criação de Booking Regular

```
Ao criar agendamento fixo:
1. Validar: aluno pertence ao studio_id
2. Buscar StudentPlan ativo do aluno
3. Contar bookings REGULAR com status CONFIRMED deste aluno
4. Se count >= student_plan.classes_per_week:
   → Erro: "Limite de aulas semanais atingido (3x)"
5. Verificar disponibilidade:
   - Calcular vagas do schedule no dia da semana
   - Se vagas_disponiveis <= 0:
     → Erro: "Horário sem vagas disponíveis"
6. Verificar conflito:
   - Buscar se aluno já tem booking no mesmo day_of_week + start_time
   - Se existe:
     → Erro: "Aluno já tem horário neste dia e hora"
7. Criar booking com:
   - booking_type = REGULAR
   - status = CONFIRMED
   - date = próxima ocorrência do dia da semana
8. Invalidar cache de availability
```

### 📜 RN-03: Cancelamento de Aula

```
Ao cancelar booking:
1. Validar: booking pertence ao aluno autenticado
2. Validar: status = CONFIRMED
3. Calcular can_cancel_until = booking.date - 8 horas
4. Se now() > can_cancel_until:
   → Erro: "Não é possível cancelar com menos de 8h de antecedência"
5. Atualizar booking:
   - status = CANCELLED
   - cancelled_at = now()
6. Criar/atualizar MakeupCredit:
   - Buscar registro do mês vigente (month_year = "2025-10")
   - Se não existe: criar com credits_available = 1
   - Se existe: credits_available += 1
7. Enviar notificação socket para admin:
   - type = BOOKING_CANCELLED
   - message = "[Aluno] cancelou aula de [Data Hora]"
8. Invalidar cache de availability
```

### 📜 RN-04: Agendamento de Reposição

```
Ao agendar reposição (makeup):
1. Validar: aluno tem créditos disponíveis no mês
   - Buscar MakeupCredit do mês vigente
   - Se credits_available <= 0:
     → Erro: "Você não tem créditos disponíveis"
2. Validar: schedule_id + date têm vagas disponíveis
   - Calcular vagas real-time
   - Se vagas <= 0:
     → Erro: "Horário sem vagas" (pode ter sido preenchido por outro)
3. Validar: aluno não tem booking no mesmo date + time
4. **TRANSAÇÃO:**
   - Criar booking:
     - booking_type = MAKEUP
     - status = CONFIRMED
   - Decrementar crédito:
     - makeup_credit.credits_available -= 1
     - makeup_credit.credits_used += 1
   - Se qualquer operação falhar: rollback completo
5. Enviar notificação socket para admin
6. Invalidar cache
```

### 📜 RN-05: Cálculo de Disponibilidade (com Redis)

```
Função: getAvailability(studio_id, date)

1. Gerar chave do cache: `availability:${studio_id}:${date}`
2. Tentar buscar do Redis:
   - Se existe: retornar imediatamente (rápido!)
   - Se não existe: continuar para cálculo

3. Buscar todos schedules ativos do studio
4. Para cada schedule:
   a. Filtrar por day_of_week da date
   b. max_capacity = schedule.max_capacity
   c. Contar bookings:
      - schedule_id = schedule.id
      - date = date
      - status IN (CONFIRMED)
   d. vagas_disponiveis = max_capacity - count_bookings
   e. Adicionar ao resultado: {
        schedule_id,
        start_time,
        instructor_name,
        available: vagas_disponiveis,
        total: max_capacity
      }
5. Ordenar por start_time
6. Salvar no Redis com TTL de 5 minutos
7. Retornar

⚠️ CRÍTICO: Invalidar cache quando:
- Booking criado → del(`availability:${studio_id}:${date}`)
- Booking cancelado → del(`availability:${studio_id}:${date}`)
- Booking de reposição → del(`availability:${studio_id}:${date}`)
- Schedule alterado → del(`availability:${studio_id}:*`) (todos os dias)
```

**Implementação da invalidação:**
```typescript
// bookings.service.ts
async createBooking(data: CreateBookingDto) {
  const booking = await this.repository.save(data)

  // Invalidar cache
  await this.cacheService.invalidateAvailability(
    data.studio_id,
    data.date
  )

  return booking
}

async cancelBooking(id: string, studioId: string) {
  const booking = await this.repository.update(id, {
    status: BookingStatus.CANCELLED,
    cancelled_at: new Date(),
  })

  // Invalidar cache
  await this.cacheService.invalidateAvailability(
    studioId,
    booking.date
  )

  return booking
}
```

### 📜 RN-06: Expiração de Créditos

```
Cron job diário (00:01):
1. Buscar todos MakeupCredit onde expires_at < today()
2. Para cada:
   - Se credits_available > 0:
     → Enviar notificação ao aluno: "Seus X créditos expiraram"
   - credits_available = 0
3. Opcional: soft delete ou manter histórico
```

### 📜 RN-07: Confirmação de Presença

```
Ao marcar presença:
1. Validar: usuário é ADMIN ou INSTRUCTOR da aula
2. Validar: booking.date <= today() (não pode marcar presença futura)
3. Atualizar booking:
   - attended = true/false
   - status = COMPLETED (se presente) ou NO_SHOW (se faltou)
   - attended_at = now()
   - marked_by = current_user.id
4. Se NO_SHOW + booking_type = MAKEUP:
   → Crédito NÃO é devolvido (regra de negócio)
5. Enviar notificação ao aluno (opcional)
```

### 📜 RN-08: Proteção contra Race Condition

```
Cenário: 2 alunos tentam agendar a última vaga simultaneamente

Solução: Row-level locking
1. BEGIN TRANSACTION
2. SELECT ... FROM schedules WHERE id = X FOR UPDATE
   → Trava a linha, segunda request espera
3. Calcular vagas
4. Se vagas > 0:
   - INSERT booking
   - COMMIT
5. Senão:
   - ROLLBACK
   - Erro: "Horário sem vagas"
```

---

## 7. Sistema de Notificações

### 🔔 Tipos de Notificações

| Tipo | Gatilho | Destinatário | Canal |
|------|---------|--------------|-------|
| **BOOKING_CANCELLED** | Aluno cancela aula | Admin | Socket + Push |
| **BOOKING_CREATED** | Aluno agenda reposição | Admin | Socket + Push |
| **SLOT_AVAILABLE** | Vaga liberada (cancelamento) | Todos alunos | Socket |
| **REMINDER_24H** | 24h antes da aula | Aluno | Push + Email |
| **REMINDER_2H** | 2h antes da aula | Aluno | Push |
| **CREDITS_EXPIRING** | 3 dias antes de expirar | Aluno | Push + Email |
| **ANNOUNCEMENT** | Admin envia comunicado | Todos do estúdio | Push + Email |

### 🌐 WebSocket (Socket.io)

**Estrutura de Rooms:**
```typescript
// Ao conectar:
socket.join(`studio:${studioId}`)           // Todos do estúdio
socket.join(`studio:${studioId}:admin`)     // Apenas admins
socket.join(`studio:${studioId}:client`)    // Apenas alunos
socket.join(`user:${userId}`)               // Usuário específico
```

**Eventos Emitidos (Server → Client):**
```typescript
// Novo booking de reposição
socket.to(`studio:${studioId}:admin`).emit('booking:created', {
  id,
  student_name,
  date,
  time
})

// Cancelamento
socket.to(`studio:${studioId}:admin`).emit('booking:cancelled', {
  id,
  student_name,
  date,
  time
})

// Vaga disponível (broadcast para alunos)
socket.to(`studio:${studioId}:client`).emit('slot:available', {
  schedule_id,
  date,
  time
})

// Comunicado
socket.to(`studio:${studioId}`).emit('announcement', {
  title,
  message
})
```

**Eventos Recebidos (Client → Server):**
```typescript
socket.on('join_studio', { studioId, userId, role })
socket.on('mark_notification_read', { notificationId })
```

### 📧 Email Queue (BullMQ + Redis)

**Jobs:**
1. **welcome-email** - Boas-vindas após cadastro
2. **invite-email** - Convite para instrutor/aluno
3. **reminder-email** - Lembrete de aula
4. **credits-expiring-email** - Alerta de expiração
5. **announcement-email** - Comunicado do estúdio

**Template de Email:** Usar Handlebars + layout com logo do estúdio

### 📱 Push Notifications (Expo)

```typescript
// Armazenar Expo Push Token
User {
  expo_push_token: string (nullable)
}

// Envio via Expo Push API
await sendPushNotification({
  to: user.expo_push_token,
  title,
  body,
  data: { bookingId, type }
})
```

---

## 8. Segurança e Multi-tenancy

### 🔒 Estratégia de Isolamento (Tenant Isolation)

**❌ NÃO USAR:** Row-Level Security (RLS) do PostgreSQL
- Motivo: Complexidade com ORMs, debugging difícil

**✅ USAR:** Middleware + Guards + Repository Pattern

#### 8.1 JWT Payload

```typescript
interface JWTPayload {
  userId: string
  studioId: string        // ← CRÍTICO
  role: 'ADMIN' | 'INSTRUCTOR' | 'CLIENT'
  iat: number
  exp: number
}
```

#### 8.2 Middleware Global

```typescript
// src/common/middleware/tenant.middleware.ts
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const user = req.user as JWTPayload

    if (!user?.studioId) {
      throw new UnauthorizedException('Studio ID not found')
    }

    // Anexa studioId na request
    req['studioId'] = user.studioId
    next()
  }
}
```

#### 8.3 Custom Decorator

```typescript
// src/common/decorators/studio-id.decorator.ts
export const StudioId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest()
    return request.studioId
  }
)

// Uso no controller:
@Get()
async findAll(@StudioId() studioId: string) {
  return this.service.findAll(studioId)
}
```

#### 8.4 Base Repository Pattern

```typescript
// src/common/repositories/base.repository.ts
export abstract class TenantRepository<T> {
  constructor(
    protected readonly repository: Repository<T>,
    protected readonly entityName: string
  ) {}

  async findAll(studioId: string, options?: FindManyOptions<T>): Promise<T[]> {
    return this.repository.find({
      where: { studio_id: studioId, ...options?.where },
      ...options
    })
  }

  async findOne(studioId: string, id: string): Promise<T> {
    const entity = await this.repository.findOne({
      where: { studio_id: studioId, id }
    })

    if (!entity) {
      throw new NotFoundException(`${this.entityName} not found`)
    }

    return entity
  }

  // ... outros métodos sempre recebem studioId
}
```

#### 8.5 Tenant Guard (Validação Extra)

```typescript
// src/common/guards/tenant.guard.ts
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest()
    const user = request.user as JWTPayload
    const studioId = request.studioId

    // Se rota tem :studioId nos params, valida se bate com JWT
    const paramsStudioId = request.params.studioId
    if (paramsStudioId && paramsStudioId !== studioId) {
      throw new ForbiddenException('Access denied to this studio')
    }

    return true
  }
}

// Uso:
@UseGuards(JwtAuthGuard, TenantGuard)
@Get(':studioId/users')
```

#### 8.6 Roles Guard

```typescript
// src/common/decorators/roles.decorator.ts
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles)

// src/common/guards/roles.guard.ts
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.get<Role[]>('roles', context.getHandler())
    if (!requiredRoles) return true

    const { user } = context.switchToHttp().getRequest()
    return requiredRoles.includes(user.role)
  }
}

// Uso:
@Roles('ADMIN')
@UseGuards(JwtAuthGuard, RolesGuard)
@Post('users')
```

### 🛡️ Checklist de Segurança

- [ ] Todas queries incluem `studio_id` no WHERE
- [ ] Senha hash com bcrypt (cost factor 10)
- [ ] JWT com expiração (7 dias)
- [ ] Refresh token implementado (opcional para MVP)
- [ ] Rate limiting (10 req/min por IP no login)
- [ ] Helmet.js para headers de segurança
- [ ] CORS configurado (apenas domínios permitidos)
- [ ] Validação de input (class-validator)
- [ ] SQL injection protegido (ORM)
- [ ] XSS protegido (sanitização de HTML)
- [ ] CSRF token (se tiver web app)
- [ ] Logs de audit trail (quem fez o quê)
- [ ] Backup diário do banco
- [ ] SSL/TLS em produção

---

## 9. Stack Tecnológico

### 🛠️ Backend

```yaml
Framework: NestJS ^10.0
Runtime: Node.js 20.x LTS

Database:
  - PostgreSQL 15+
  - ORM: Prisma ^5.0 (ou TypeORM ^0.3)

Auth:
  - @nestjs/jwt
  - @nestjs/passport
  - bcrypt ^5.0

Real-time:
  - @nestjs/websockets
  - socket.io ^4.0

Queue/Jobs:
  - @nestjs/bull
  - bull ^4.0
  - ioredis ^5.0

Storage:
  - AWS SDK (S3) ou @aws-sdk/client-s3
  - Alternativa: Cloudflare R2

Validation:
  - class-validator ^0.14
  - class-transformer ^0.5

Logging:
  - winston ^3.0
  - @sentry/node (error tracking)

Email:
  - nodemailer ^6.0
  - handlebars ^4.0 (templates)

Testing:
  - Jest
  - Supertest
  - @faker-js/faker (mock data)

DevOps:
  - Docker + Docker Compose
  - ESLint + Prettier
  - Husky (pre-commit hooks)
```

### 🔴 Redis (Cache + Queue)

**Por que usar Redis no MVP:**

```yaml
Propósito: Cache de alta performance + Sistema de filas assíncronas

Casos de uso essenciais:
  1. Cache de disponibilidade de vagas (CRÍTICO)
  2. Fila de emails (BullMQ)
  3. Rate limiting (proteção contra ataques)
  4. Session storage (opcional)
  5. Preparação para escala futura
```

**Configuração:**
```typescript
// config/redis.config.ts
export default () => ({
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD,
    db: 0,
  },
})

// Uso para Cache (availability)
@Injectable()
export class AvailabilityService {
  constructor(@InjectRedis() private readonly redis: Redis) {}

  async getAvailability(studioId: string, date: string) {
    const cacheKey = `availability:${studioId}:${date}`

    // Tentar buscar do cache
    const cached = await this.redis.get(cacheKey)
    if (cached) return JSON.parse(cached)

    // Calcular vagas (query pesada)
    const availability = await this.calculateAvailability(studioId, date)

    // Cachear por 5 minutos
    await this.redis.setex(cacheKey, 300, JSON.stringify(availability))

    return availability
  }

  async invalidateCache(studioId: string, date: string) {
    const cacheKey = `availability:${studioId}:${date}`
    await this.redis.del(cacheKey)
  }
}

// Uso para Fila de Emails (BullMQ)
@Processor('email')
export class EmailProcessor {
  @Process('welcome')
  async sendWelcomeEmail(job: Job) {
    const { email, name, studioName } = job.data
    await this.emailService.sendWelcome(email, name, studioName)
  }

  @Process('reminder')
  async sendReminderEmail(job: Job) {
    const { email, className, date } = job.data
    await this.emailService.sendReminder(email, className, date)
  }
}

// Adicionar job à fila
await this.emailQueue.add('welcome', {
  email: user.email,
  name: user.name,
  studioName: studio.name,
})
```

**Bibliotecas necessárias:**
```bash
npm install @nestjs/bull bull ioredis
npm install @nestjs/cache-manager cache-manager cache-manager-ioredis
```

### 📱 Mobile

```yaml
Framework: Expo SDK 52+
Navigation: Expo Router (file-based)

State Management:
  - React Query ^5.0 (server state + cache)
  - Zustand ^4.0 (client state)

UI:
  - React Native Paper (ou NativeBase)
  - React Native Reanimated
  - React Native Gesture Handler

Forms:
  - React Hook Form ^7.0
  - Zod ^3.0 (validation)

Network:
  - Axios ^1.0
  - socket.io-client ^4.0

Notifications:
  - expo-notifications
  - expo-device

Storage:
  - @react-native-async-storage/async-storage

Date:
  - date-fns ^3.0 (lightweight)

Testing:
  - Jest
  - React Native Testing Library
  - Detox (E2E)
```

### 🗄️ Database (PostgreSQL Local)

**Configuração para Desenvolvimento (.env):**
```env
# Application
NODE_ENV=development
PORT=3000
APP_URL=http://localhost:3000

# PostgreSQL (Docker)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=pilates_whitelabel
DB_USER=postgres
DB_PASSWORD=postgres123
DB_POOL_MIN=2
DB_POOL_MAX=20
DB_SSL=false

# Redis (Docker)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# Email (desenvolvimento - Mailtrap ou log)
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your-mailtrap-user
SMTP_PASS=your-mailtrap-pass
EMAIL_FROM=noreply@pilatesapp.com

# Storage
STORAGE_TYPE=local
UPLOAD_PATH=./uploads

# Rate Limiting
RATE_LIMIT_TTL=60
RATE_LIMIT_MAX=100
```

**Docker Compose (desenvolvimento):**
```yaml
# docker-compose.yml
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    container_name: pilates_postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: pilates_whitelabel
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres123
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    container_name: pilates_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

**Comandos úteis:**
```bash
# Iniciar banco
docker-compose up -d

# Ver logs
docker-compose logs -f postgres

# Acessar psql
docker exec -it pilates_postgres psql -U postgres -d pilates_whitelabel

# Parar
docker-compose down

# Limpar volumes (CUIDADO: apaga dados)
docker-compose down -v
```

### 🖥️ Infraestrutura

**Desenvolvimento (Local):**
```yaml
Database:
  - PostgreSQL 15 via Docker Compose

Redis:
  - Redis 7 via Docker Compose ✅ OBRIGATÓRIO
  - Usado para:
    • Cache de disponibilidade de vagas (performance)
    • Fila de emails assíncronos (BullMQ)
    • Rate limiting (segurança)

Backend API:
  - Node.js 20.x LTS
  - NestJS rodando localmente (npm run start:dev)
  - Hot reload ativo para desenvolvimento rápido

Storage:
  - Sistema de arquivos local (/uploads)
  - Migrar para Cloudflare R2 no deploy

Mobile:
  - Expo Go (desenvolvimento)
  - Build via EAS quando pronto para produção
```

**Servidor Próprio (Produção):**
```yaml
Infraestrutura:
  - Servidor próprio (VPS/Dedicado)
  - Docker Compose para orquestração
  - Nginx como reverse proxy
  - SSL/TLS (Let's Encrypt)

Services:
  - PostgreSQL (container ou instalado)
  - Redis (container)
  - Backend NestJS (PM2 ou Docker)
  - Storage local ou Cloudflare R2

Backup:
  - PostgreSQL: dump diário automatizado
  - Uploads: sync para bucket externo

Monitoring:
  - Logs: Winston + arquivo
  - Errors: Sentry (opcional, free tier)
  - Uptime: UptimeRobot (free)
```

---

## 10. Roadmap e Priorização

### 🗓️ Mês 1 - Fundação (Semanas 1-4)

**Semana 1-2: Setup + Auth + Studios**
- [x] Setup projeto NestJS + Prisma
- [x] Setup banco PostgreSQL (migrations)
- [x] Módulo Auth (JWT + Guards)
- [x] Módulo Studios (CRUD)
- [x] Cadastro inicial de estúdio (onboarding)
- [x] Multi-tenancy middleware
- [x] Seeds com dados de teste

**Semana 3-4: Users + Plans**
- [x] Módulo Users (CRUD com roles)
- [x] Módulo StudentPlans
- [x] Validação de limite de alunos por plano
- [x] Sistema de convites (email mock)
- [x] Testes unitários (auth, users, studios)

### 🗓️ Mês 2 - Core do Agendamento (Semanas 5-8)

**Semana 5-6: Schedules + Bookings**
- [x] Módulo Schedules (horários fixos semanais)
- [x] Módulo Bookings (agendamentos regulares)
- [x] Lógica de cálculo de vagas disponíveis
- [x] Validação de conflitos
- [x] Validação de limite de aulas por plano
- [x] Índices de performance

**Semana 7-8: Cancelamento + Créditos**
- [x] Sistema de cancelamento (regra 8h)
- [x] Módulo MakeupCredits
- [x] Agendamento de reposição
- [x] Race condition handling (locking)
- [x] Testes E2E do fluxo completo

### 🗓️ Mês 3 - Mobile + Real-time (Semanas 9-12)

**Semana 9-10: Mobile App v1**
- [x] Setup Expo + Expo Router
- [x] Telas de autenticação (login, studio select)
- [x] Telas do aluno:
  - Home (próximas aulas)
  - Agenda (calendário)
  - Reposição (lista de vagas)
  - Perfil
- [x] Integração com API (axios + React Query)
- [x] Sistema de temas (dynamic colors)

**Semana 11-12: Notificações + Presença**
- [x] Socket.io backend + frontend
- [x] Notificações real-time (cancelamento, nova vaga)
- [x] Expo Push Notifications setup
- [x] Sistema de presença/check-in
- [x] Tela de presença para instrutor

### 🗓️ Mês 4 - Admin + Polimento (Semanas 13-16)

**Semana 13-14: Admin Features**
- [x] Dashboard admin (métricas)
- [x] Calendário visual (verde/vermelho)
- [x] Gestão de usuários (CRUD completo no app)
- [x] Gestão de horários fixos
- [x] Relatórios básicos (presença, ocupação)

**Semana 15: Whitelabel**
- [x] Módulo Themes
- [x] Upload de logo (S3/R2)
- [x] Seleção de cores
- [x] Seleção de fontes
- [x] Preview no app

**Semana 16: Testes + Deploy**
- [x] Testes E2E completos
- [x] Load testing (K6 ou Artillery)
- [x] Correção de bugs
- [x] Deploy produção
- [x] Documentação técnica
- [x] Handoff para QA/Usuários beta

---

### 🎯 Priorização: Core vs. Nice-to-have

#### ✅ CORE (Obrigatório para MVP)
1. Auth multi-tenant
2. CRUD studios, users, schedules
3. Sistema de agendamento fixo
4. Cálculo de vagas disponíveis
5. Cancelamento + créditos
6. Reposição de aulas
7. App mobile (aluno + admin)
8. Notificações socket (básico)
9. Sistema de presença
10. Tenant isolation robusto

#### ⚠️ IMPORTANTE (Inclui se tempo permitir)
11. Push notifications
12. Email transacional
13. Relatórios (CSV export)
14. Dashboard com métricas
15. Sistema de convites
16. Whitelabel (logo + cores)
17. Calendário visual (verde/vermelho)

#### 📦 NICE-TO-HAVE (Pós-MVP)
18. Pagamentos automatizados
19. Multi-language (i18n)
20. App web completo
21. Smart TV
22. Sistema de waitlist
23. Integração Google Calendar
24. Chat in-app
25. Avaliação de instrutores
26. Planos customizados
27. Relatórios avançados (gráficos)
28. Exportação PDF
29. Domínio customizado por estúdio
30. White-label completo (app próprio)

---

## 11. Riscos e Mitigações

| # | Risco | Probabilidade | Impacto | Mitigação |
|---|-------|---------------|---------|-----------|
| **R1** | **Cálculo de vagas com bugs** | Alta | Crítico | • Testes unitários + E2E exaustivos<br>• Validação dupla (frontend + backend)<br>• Logging detalhado de cada cálculo<br>• QA manual focado nisso |
| **R2** | **Race condition (2 alunos, 1 vaga)** | Média | Alto | • Row-level locking nas transactions<br>• Testes de concorrência (K6)<br>• Retry logic no frontend |
| **R3** | **Tenant leak (dados vazando)** | Baixa | Crítico | • Middleware + Guards em todas rotas<br>• Testes E2E com múltiplos estúdios<br>• Code review focado nisso<br>• Audit log |
| **R4** | **Performance em estúdios grandes** | Média | Médio | • Índices de banco otimizados<br>• Cache agressivo (Redis)<br>• Query optimization<br>• Load testing antes do launch |
| **R5** | **Socket.io não escala** | Baixa | Médio | • Para MVP, server único é ok<br>• Futuro: Redis adapter<br>• Monitorar conexões simultâneas |
| **R6** | **Complexidade do sistema de reposição** | Alta | Médio | • Simplificar regras para MVP<br>• Remover regra de "30min para desistir"<br>• Focar no happy path |
| **R7** | **UX confusa para usuários** | Média | Médio | • Testes de usabilidade<br>• Onboarding tutorial<br>• Tooltips e help text<br>• Vídeos explicativos |
| **R8** | **Delay no cronograma** | Alta | Médio | • Buffer de 2 semanas<br>• Priorizar core rigorosamente<br>• Daily standups<br>• Remover features se necessário |
| **R9** | **Bugs em produção** | Média | Alto | • Sentry para error tracking<br>• Logs estruturados (Winston)<br>• Feature flags (LaunchDarkly)<br>• Rollback fácil (Railway) |
| **R10** | **Falta de documentação técnica** | Média | Médio | • Este documento 😊<br>• JSDoc/TSDoc no código<br>• README detalhado<br>• Swagger/OpenAPI |

---

## 12. Edge Cases e Cenários Especiais

### 🔍 EC-01: Feriados e Fechamento Temporário

**Cenário:** Estúdio fecha em feriado nacional

**Solução para MVP:**
- Admin desativa horários manualmente para aquela data específica
- Ou: cria um campo `schedules.exceptions` (json array de datas)

**Pós-MVP:** Calendário de feriados automático

---

### 🔍 EC-02: Instrutor Ausente

**Cenário:** Instrutor falta inesperadamente

**Solução:**
1. Admin acessa agenda do dia
2. Marca instrutor como ausente
3. Opções:
   - Cancelar todas aulas do dia (alunos ganham crédito)
   - Realocar para outro instrutor
   - Manter aulas com instrutor substituto

**Para MVP:** Apenas opção de cancelamento manual

---

### 🔍 EC-03: Aluno Muda de Plano

**Cenário:** Aluno quer trocar de 2x para 3x por semana

**Solução:**
1. Admin cria novo StudentPlan
2. Desativa plano antigo (is_active = false)
3. Aluno pode adicionar mais 1 horário fixo
4. Créditos do mês seguem do plano antigo (não reseta)

---

### 🔍 EC-04: Aluno Novo no Meio do Mês

**Cenário:** Aluno se cadastra dia 15, plano é 3x/semana

**Solução para MVP:**
- Créditos são proporcionais? **Não**, sempre ganha o total do plano
- Validade dos créditos? Até o fim do mês seguinte
- Plano começa a valer imediatamente

---

### 🔍 EC-05: Estúdio Atinge Limite de Alunos

**Cenário:** Estúdio Free (20 alunos) quer cadastrar o 21º

**Solução:**
1. Sistema bloqueia cadastro
2. Modal: "Limite atingido. Faça upgrade para Starter (50 alunos)"
3. Botão "Ver planos" → página de pricing
4. Admin pode desativar alunos inativos para liberar vagas

---

### 🔍 EC-06: Dois Instrutores no Mesmo Horário

**Cenário:** Horário 10h tem Maria e João

**Solução para MVP (SIMPLIFICADA):**
- Capacidade máxima = aparelhos do estúdio (não duplica)
- Ex: 8 aparelhos = 8 vagas total (não 16)
- Ambos instrutores aparecem na lista do horário

**Justificativa:** Evitar complexidade de "instrutor A tem X alunos, instrutor B tem Y"

---

### 🔍 EC-07: Aluno Tenta Agendar 2 Reposições no Mesmo Dia

**Cenário:** Aluno quer fazer 2 aulas no mesmo dia

**Solução para MVP:**
- **Permitir**, desde que sejam horários diferentes
- Validação: não pode no mesmo horário (ex: não pode fazer 10h duas vezes)

---

### 🔍 EC-08: Crédito Expira Amanhã e Não Há Vagas

**Cenário:** Aluno tem 1 crédito, expira dia 31, mas não há vaga até lá

**Solução para MVP:**
- Crédito expira (regra de negócio)
- Sistema envia notificação 3 dias antes: "Seus créditos expiram em 3 dias"
- Aluno é incentivado a cancelar aulas com antecedência

**Pós-MVP:** Sistema de waitlist automático

---

### 🔍 EC-09: Admin Deleta Instrutor com Aulas Agendadas

**Cenário:** Admin quer remover instrutor que tem aulas futuras

**Solução:**
1. Sistema valida: se instrutor tem bookings futuros
2. Se sim: erro "Não é possível remover. Realoque as aulas primeiro"
3. Admin precisa:
   - Desativar horários fixos do instrutor
   - Ou realocar para outro instrutor
4. Depois pode soft-delete (is_active = false)

---

### 🔍 EC-10: Sincronização Socket Falha

**Cenário:** Admin cancela aula, mas notificação não chega

**Solução:**
- Frontend faz polling a cada 30s (fallback)
- React Query `refetchInterval` configurado
- Se socket desconecta, mostra banner: "Reconectando..."

---

## 📝 Conclusão e Próximos Passos

Este documento define as bases do sistema whitelabel de agendamento para estúdios de pilates. Com foco em um **MVP robusto em 3-4 meses**, priorizamos:

✅ **Core:** Auth multi-tenant + Agendamento + Reposição + Mobile
✅ **Segurança:** Tenant isolation + Guards + Validações
✅ **Performance:** Redis Cache + Índices DB + Otimizações
✅ **UX:** Notificações real-time + Whitelabel
✅ **Infraestrutura:** PostgreSQL + Redis (local via Docker)

### 🚀 Próximos Passos Imediatos

1. **Revisar e aprovar** este documento

2. **Setup do ambiente local:**
   ```bash
   # 1. Criar docker-compose.yml
   # 2. Subir PostgreSQL + Redis
   docker-compose up -d

   # 3. Verificar se está rodando
   docker ps

   # 4. Testar conexão Redis
   docker exec -it pilates_redis redis-cli ping
   # Resposta esperada: PONG
   ```

3. **Setup Backend (NestJS):**
   ```bash
   # Criar projeto
   npx @nestjs/cli new backend
   cd backend

   # Instalar dependências
   npm install @nestjs/config @nestjs/jwt @nestjs/passport
   npm install @prisma/client prisma
   npm install @nestjs/bull bull ioredis
   npm install @nestjs/websockets socket.io
   npm install bcrypt class-validator class-transformer

   # Setup Prisma
   npx prisma init

   # Criar .env (copiar do documento)
   ```

4. **Setup Mobile (Expo):**
   ```bash
   npx create-expo-app mobile --template blank-typescript
   cd mobile
   npm install @react-navigation/native expo-router
   npm install @tanstack/react-query zustand
   npm install axios socket.io-client
   ```

5. **Sprint 1:** Implementar Auth + Studios + Users

6. **Design:** Wireframes das telas principais (Figma)

7. **Kick-off:** Daily standups + tracking (Jira/Linear)

### 📞 Dúvidas e Ajustes

Este documento é vivo e será atualizado conforme necessário. Quaisquer mudanças nas regras de negócio devem ser documentadas aqui.

---

**Documento atualizado em:** 2025-10-26
**Versão:** 1.0
**Responsável:** Claude Code (análise) + Equipe de desenvolvimento
