# 🔄 API Flow - Guia Completo de Fluxos e Endpoints

> **Sistema Whitelabel Multi-Tenant para Gestão de Estúdios de Pilates**

## 📚 Índice

1. [Visão Geral](#visão-geral)
2. [Módulos Implementados](#módulos-implementados)
3. [Jornadas de Usuário](#jornadas-de-usuário)
4. [Fluxos Completos](#fluxos-completos)
5. [Reference Completo](#reference-completo)
6. [Dados do Seed](#dados-do-seed)
7. [Validações e Regras](#validações-e-regras)
8. [Troubleshooting](#troubleshooting)
9. [Próximos Passos](#próximos-passos)

---

## 🎯 Visão Geral

### Base URL
```
http://localhost:3000/api
```

### Autenticação
Todos os endpoints protegidos requerem JWT Bearer Token:
```bash
Authorization: Bearer {accessToken}
```

### Roles Disponíveis
- **ADMIN**: Owner do estúdio (acesso total)
- **INSTRUCTOR**: Instrutor (gestão de suas aulas)
- **CLIENT**: Cliente/Aluno (agendamentos pessoais)

### Multi-Tenancy
Todos os dados são isolados por `studioId` (extraído do JWT token).

---

## ✅ Módulos Implementados

| Fase | Módulo | Status | Endpoints |
|------|--------|--------|-----------|
| 1 | Studios | ✅ Completo | 5 |
| 2 | Auth | ✅ Completo | 2 |
| 3 | Users | ✅ Completo | 5 |
| 5 | Schedules | ✅ Completo | 5 |
| 6 | StudentPlans | ✅ Completo | 5 |
| 7 | Bookings | ✅ Completo | 6 |
| **Total** | **6 módulos** | | **28 endpoints** |

---

## 👥 Jornadas de Usuário

### 🏢 Jornada 1: Studio Owner (ADMIN)

#### Setup Inicial do Estúdio

```bash
# PASSO 1: Criar estúdio (endpoint público)
curl -X POST http://localhost:3000/api/studios \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Pilates Centro",
    "cnpj": "12345678901234",
    "plan": "PREMIUM",
    "equipmentCount": 15,
    "operatingDays": ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
    "ownerName": "Maria Silva",
    "ownerCpf": "12345678900",
    "ownerBirthDate": "1985-03-15",
    "ownerEmail": "maria@pilatescentro.com",
    "ownerPassword": "senha123456",
    "ownerPhone": "11987654321"
  }'

# Resposta:
# {
#   "id": "103a2a5c-4c9d-4ab8-a8bc-269b58c43b76",
#   "slug": "pilates-centro",
#   "message": "Estúdio criado com sucesso!"
# }
```

```bash
# PASSO 2: Login como owner
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "maria@pilatescentro.com",
    "password": "senha123456",
    "studioSlug": "pilates-centro"
  }'

# Resposta:
# {
#   "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "user": {
#     "id": "fd3bc58b-46ea-4d53-be69-775150e70d2a",
#     "name": "Maria Silva",
#     "email": "maria@pilatescentro.com",
#     "role": "ADMIN"
#   }
# }

# ⚠️ Salvar o accessToken para próximas requests
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

```bash
# PASSO 3: Cadastrar primeiro instrutor
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Carlos Instrutor",
    "email": "carlos@pilatescentro.com",
    "cpf": "98765432100",
    "birthDate": "1988-05-20",
    "phone": "11912345678",
    "password": "senha123456",
    "role": "INSTRUCTOR",
    "instructorLevel": "ADVANCED",
    "instructorCapacity": 8
  }'
```

```bash
# PASSO 4: Configurar horários recorrentes
curl -X POST http://localhost:3000/api/schedules \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "instructorId": "{id-do-carlos}",
    "dayOfWeek": 1,
    "startTime": "09:00",
    "endTime": "10:00",
    "maxCapacity": 8
  }'

# Repetir para outros dias/horários...
```

```bash
# PASSO 5: Cadastrar cliente
curl -X POST http://localhost:3000/api/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Cliente",
    "email": "joao@gmail.com",
    "cpf": "55566677788",
    "birthDate": "1995-01-15",
    "phone": "11934567890",
    "password": "senha123456",
    "role": "CLIENT"
  }'
```

```bash
# PASSO 6: Criar plano para o cliente
curl -X POST http://localhost:3000/api/student-plans \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "studentId": "{id-do-joao}",
    "classesPerWeek": 3,
    "makeupCreditsPerMonth": 3,
    "startDate": "2025-10-01",
    "endDate": "2025-11-01"
  }'
```

---

### 👤 Jornada 2: Cliente (CLIENT)

#### Agendando Primeira Aula

```bash
# PASSO 1: Login como cliente
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "joao@gmail.com",
    "password": "senha123456",
    "studioSlug": "pilates-centro"
  }'

# Salvar token
TOKEN_CLIENT="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

```bash
# PASSO 2: Ver horários disponíveis
curl http://localhost:3000/api/schedules \
  -H "Authorization: Bearer $TOKEN_CLIENT"

# Lista todos os schedules do estúdio
```

```bash
# PASSO 3: Verificar meu plano ativo
curl http://localhost:3000/api/student-plans \
  -H "Authorization: Bearer $TOKEN_CLIENT"

# Como CLIENT, retorna apenas seus planos
```

```bash
# PASSO 4: Criar reserva para segunda-feira
curl -X POST http://localhost:3000/api/bookings \
  -H "Authorization: Bearer $TOKEN_CLIENT" \
  -H "Content-Type: application/json" \
  -d '{
    "scheduleId": "{id-schedule-segunda-9h}",
    "date": "2025-11-04",
    "bookingType": "REGULAR"
  }'

# ✅ Validações automáticas:
# - Tem plano ativo?
# - Não excedeu limite semanal?
# - Não tem conflito de horário?
# - Há vagas disponíveis?
# - Data é válida para o schedule?
```

```bash
# PASSO 5: Ver minhas reservas
curl http://localhost:3000/api/bookings \
  -H "Authorization: Bearer $TOKEN_CLIENT"

# Como CLIENT, vê apenas suas próprias reservas
```

#### Cancelando Reserva

```bash
# PASSO 6: Cancelar reserva (até 2h antes)
curl -X PATCH http://localhost:3000/api/bookings/{bookingId}/cancel \
  -H "Authorization: Bearer $TOKEN_CLIENT" \
  -H "Content-Type: application/json" \
  -d '{
    "cancellationReason": "Imprevisto pessoal"
  }'

# ✅ Validação: Prazo de 2h antes é respeitado
```

---

### 🧘 Jornada 3: Instrutor (INSTRUCTOR)

```bash
# PASSO 1: Login como instrutor
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "carlos@pilatescentro.com",
    "password": "senha123456",
    "studioSlug": "pilates-centro"
  }'

TOKEN_INSTRUCTOR="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

```bash
# PASSO 2: Ver meus horários configurados
curl "http://localhost:3000/api/schedules?instructorId={meu-id}" \
  -H "Authorization: Bearer $TOKEN_INSTRUCTOR"
```

```bash
# PASSO 3: Ver bookings do dia (hoje)
curl "http://localhost:3000/api/bookings?date=2025-10-28&status=CONFIRMED" \
  -H "Authorization: Bearer $TOKEN_INSTRUCTOR"
```

```bash
# PASSO 4: Marcar presença de um aluno
curl -X PATCH http://localhost:3000/api/bookings/{bookingId} \
  -H "Authorization: Bearer $TOKEN_INSTRUCTOR" \
  -H "Content-Type: application/json" \
  -d '{
    "attended": true
  }'

# Status muda para COMPLETED automaticamente
```

---

## 🔄 Fluxos Completos

### Fluxo A: Do Zero ao Primeiro Agendamento

```mermaid
graph TD
    A[Criar Estúdio] --> B[Login Owner]
    B --> C[Cadastrar Instrutor]
    C --> D[Criar Schedules]
    D --> E[Cadastrar Cliente]
    E --> F[Criar StudentPlan]
    F --> G[Cliente faz Login]
    G --> H[Cliente cria Booking]
```

**Tempo estimado:** ~5-10 minutos

**Script completo:**
```bash
#!/bin/bash

# 1. Criar estúdio
STUDIO_RESPONSE=$(curl -s -X POST http://localhost:3000/api/studios -H "Content-Type: application/json" -d '{...}')
STUDIO_SLUG=$(echo $STUDIO_RESPONSE | jq -r '.slug')

# 2. Login owner
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"maria@pilatescentro.com\",\"password\":\"senha123456\",\"studioSlug\":\"$STUDIO_SLUG\"}" | jq -r '.accessToken')

# 3. Criar instrutor
INSTRUCTOR_ID=$(curl -s -X POST http://localhost:3000/api/users -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{...}' | jq -r '.id')

# 4. Criar schedule
SCHEDULE_ID=$(curl -s -X POST http://localhost:3000/api/schedules -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"instructorId\":\"$INSTRUCTOR_ID\",...}" | jq -r '.id')

# 5. Criar cliente
CLIENT_ID=$(curl -s -X POST http://localhost:3000/api/users -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{...}' | jq -r '.id')

# 6. Criar plano
curl -s -X POST http://localhost:3000/api/student-plans -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"studentId\":\"$CLIENT_ID\",...}"

# 7. Login cliente
CLIENT_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"joao@gmail.com\",\"password\":\"senha123456\",\"studioSlug\":\"$STUDIO_SLUG\"}" | jq -r '.accessToken')

# 8. Criar booking
curl -s -X POST http://localhost:3000/api/bookings -H "Authorization: Bearer $CLIENT_TOKEN" -H "Content-Type: application/json" -d "{\"scheduleId\":\"$SCHEDULE_ID\",\"date\":\"2025-11-04\",\"bookingType\":\"REGULAR\"}"

echo "✅ Fluxo completo executado!"
```

---

### Fluxo B: Gestão Semanal de Aulas (ADMIN)

```bash
# Segunda-feira 08:00 - Ver bookings da semana
curl "http://localhost:3000/api/bookings?date=2025-10-28" \
  -H "Authorization: Bearer $TOKEN"

# Terça-feira 18:00 - Marcar presenças do dia
curl -X PATCH http://localhost:3000/api/bookings/{booking1}/attended \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"attended": true}'

# Quarta-feira 10:00 - Cliente cancela (dentro do prazo)
curl -X PATCH http://localhost:3000/api/bookings/{booking2}/cancel \
  -H "Authorization: Bearer $TOKEN_CLIENT" \
  -d '{"cancellationReason": "Médico"}'

# Sexta-feira 17:00 - Gerar relatório semanal
curl "http://localhost:3000/api/bookings?status=COMPLETED" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 📖 Reference Completo

### 1️⃣ Studios Module

| Método | Endpoint | Role | Descrição |
|--------|----------|------|-----------|
| POST | `/api/studios` | Público | Criar estúdio (onboarding) |
| GET | `/api/studios` | ADMIN | Listar estúdios |
| GET | `/api/studios/:id` | ADMIN | Buscar por ID |
| PATCH | `/api/studios/:id` | ADMIN | Atualizar estúdio |
| DELETE | `/api/studios/:id` | ADMIN | Deletar estúdio |

**Exemplo - Criar Estúdio:**
```bash
POST /api/studios
Content-Type: application/json

{
  "name": "Pilates Centro",
  "cnpj": "12345678901234",
  "plan": "FREE|STARTER|PREMIUM",
  "equipmentCount": 8,
  "operatingDays": ["MON", "TUE", "WED", "THU", "FRI"],
  "ownerName": "Maria Silva",
  "ownerCpf": "12345678900",
  "ownerBirthDate": "1985-03-15",
  "ownerEmail": "maria@pilatescentro.com",
  "ownerPassword": "senha123456",
  "ownerPhone": "11987654321"
}
```

**Validações:**
- ✅ CNPJ único (14 dígitos)
- ✅ CPF único (11 dígitos)
- ✅ Email único por estúdio
- ✅ Senha mínima 8 caracteres
- ✅ Slug gerado automaticamente

---

### 2️⃣ Auth Module

| Método | Endpoint | Role | Descrição |
|--------|----------|------|-----------|
| POST | `/api/auth/login` | Público | Login (retorna JWT) |
| GET | `/api/auth/me` | Autenticado | Dados do usuário logado |

**Exemplo - Login:**
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "maria@pilatescentro.com",
  "password": "senha123456",
  "studioSlug": "pilates-centro"
}

# Resposta:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "name": "Maria Silva",
    "email": "maria@pilatescentro.com",
    "role": "ADMIN",
    "studioId": "uuid"
  }
}
```

**JWT Payload:**
```json
{
  "sub": "userId",
  "email": "user@email.com",
  "studioId": "studioId",
  "role": "ADMIN|INSTRUCTOR|CLIENT"
}
```

---

### 3️⃣ Users Module

| Método | Endpoint | Role | Descrição |
|--------|----------|------|-----------|
| POST | `/api/users` | ADMIN | Criar usuário (instrutor/cliente) |
| GET | `/api/users` | ADMIN, INSTRUCTOR | Listar usuários |
| GET | `/api/users/:id` | ADMIN, INSTRUCTOR | Buscar por ID |
| PATCH | `/api/users/:id` | ADMIN | Atualizar usuário |
| DELETE | `/api/users/:id` | ADMIN | Deletar usuário |

**Exemplo - Criar Instrutor:**
```bash
POST /api/users
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "Carlos Instrutor",
  "email": "carlos@pilatescentro.com",
  "cpf": "98765432100",
  "birthDate": "1988-05-20",
  "phone": "11912345678",
  "password": "senha123456",
  "role": "INSTRUCTOR",
  "instructorLevel": "BEGINNER|INTERMEDIATE|ADVANCED",
  "instructorCapacity": 8
}
```

**Exemplo - Criar Cliente:**
```bash
POST /api/users
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "João Cliente",
  "email": "joao@gmail.com",
  "cpf": "55566677788",
  "birthDate": "1995-01-15",
  "phone": "11934567890",
  "password": "senha123456",
  "role": "CLIENT"
}
```

**Filtros disponíveis (GET /api/users):**
- `?role=CLIENT|INSTRUCTOR`
- `?isActive=true|false`
- `?email=joao@gmail.com`

---

### 4️⃣ Schedules Module

| Método | Endpoint | Role | Descrição |
|--------|----------|------|-----------|
| POST | `/api/schedules` | ADMIN, INSTRUCTOR | Criar horário recorrente |
| GET | `/api/schedules` | ADMIN, INSTRUCTOR, CLIENT | Listar horários |
| GET | `/api/schedules/:id` | ADMIN, INSTRUCTOR, CLIENT | Buscar por ID |
| PATCH | `/api/schedules/:id` | ADMIN, INSTRUCTOR | Atualizar horário |
| DELETE | `/api/schedules/:id` | ADMIN | Deletar horário |

**Exemplo - Criar Schedule:**
```bash
POST /api/schedules
Authorization: Bearer {token}
Content-Type: application/json

{
  "instructorId": "uuid-do-instrutor",
  "dayOfWeek": 1,
  "startTime": "09:00",
  "endTime": "10:00",
  "maxCapacity": 8
}
```

**dayOfWeek:**
- 0 = Domingo
- 1 = Segunda
- 2 = Terça
- 3 = Quarta
- 4 = Quinta
- 5 = Sexta
- 6 = Sábado

**Validações:**
- ✅ Instrutor pertence ao estúdio
- ✅ Instrutor tem role INSTRUCTOR
- ✅ dayOfWeek está em operatingDays do estúdio
- ✅ Horário está dentro de operatingHours
- ✅ endTime > startTime
- ✅ maxCapacity ≤ equipmentCount
- ✅ Não há conflito de horário para o instrutor

**Filtros disponíveis:**
- `?instructorId=uuid`
- `?dayOfWeek=1`
- `?isActive=true`

---

### 5️⃣ StudentPlans Module

| Método | Endpoint | Role | Descrição |
|--------|----------|------|-----------|
| POST | `/api/student-plans` | ADMIN | Criar plano para aluno |
| GET | `/api/student-plans` | ADMIN, INSTRUCTOR | Listar planos |
| GET | `/api/student-plans/:id` | ADMIN, INSTRUCTOR | Buscar por ID |
| PATCH | `/api/student-plans/:id` | ADMIN | Atualizar plano |
| DELETE | `/api/student-plans/:id` | ADMIN | Deletar plano |

**Exemplo - Criar Plano Mensal:**
```bash
POST /api/student-plans
Authorization: Bearer {token}
Content-Type: application/json

{
  "studentId": "uuid-do-aluno",
  "classesPerWeek": 3,
  "makeupCreditsPerMonth": 3,
  "startDate": "2025-10-01",
  "endDate": "2025-11-01"
}
```

**Exemplo - Criar Plano Ilimitado:**
```bash
POST /api/student-plans
Authorization: Bearer {token}
Content-Type: application/json

{
  "studentId": "uuid-do-aluno",
  "classesPerWeek": 5,
  "makeupCreditsPerMonth": 5,
  "startDate": "2025-09-01"
  // Sem endDate = ilimitado
}
```

**Validações:**
- ✅ Student tem role CLIENT
- ✅ Aluno não tem plano ativo (apenas 1 por vez)
- ✅ endDate > startDate (se fornecido)
- ✅ classesPerWeek entre 1-7
- ✅ makeupCreditsPerMonth entre 0-10

**Filtros disponíveis:**
- `?studentId=uuid`
- `?isActive=true`

---

### 6️⃣ Bookings Module

| Método | Endpoint | Role | Descrição |
|--------|----------|------|-----------|
| POST | `/api/bookings` | ADMIN, INSTRUCTOR, CLIENT | Criar reserva |
| GET | `/api/bookings` | ADMIN, INSTRUCTOR, CLIENT | Listar reservas |
| GET | `/api/bookings/:id` | ADMIN, INSTRUCTOR, CLIENT | Buscar por ID |
| PATCH | `/api/bookings/:id` | ADMIN, INSTRUCTOR, CLIENT | Atualizar reserva |
| PATCH | `/api/bookings/:id/cancel` | ADMIN, INSTRUCTOR, CLIENT | Cancelar reserva |
| DELETE | `/api/bookings/:id` | ADMIN | Deletar reserva |

**Exemplo - Criar Booking (como CLIENT):**
```bash
POST /api/bookings
Authorization: Bearer {token-client}
Content-Type: application/json

{
  "scheduleId": "uuid-do-schedule",
  "date": "2025-11-04",
  "bookingType": "REGULAR"
}

// studentId opcional - usa usuário logado se não fornecido
```

**Exemplo - Criar Booking (como ADMIN para aluno):**
```bash
POST /api/bookings
Authorization: Bearer {token-admin}
Content-Type: application/json

{
  "scheduleId": "uuid-do-schedule",
  "studentId": "uuid-do-aluno",
  "date": "2025-11-04",
  "bookingType": "REGULAR"
}
```

**bookingType:**
- `REGULAR`: Aula normal do plano
- `MAKEUP`: Aula de reposição (usa crédito)

**bookingStatus:**
- `CONFIRMED`: Reserva confirmada
- `CANCELLED`: Cancelada pelo aluno
- `COMPLETED`: Aula realizada (presença marcada)
- `NO_SHOW`: Aluno não compareceu

**Validações (11 regras):**
1. ✅ Schedule existe e pertence ao estúdio
2. ✅ Há vagas disponíveis (maxCapacity)
3. ✅ Aluno existe e é CLIENT
4. ✅ Aluno tem plano ativo e válido
5. ✅ Data corresponde ao dayOfWeek do schedule
6. ✅ Data não está no passado
7. ✅ Aluno não excedeu limite semanal (classesPerWeek)
8. ✅ Aluno não tem conflito de horário no mesmo dia
9. ✅ Prazo de cancelamento calculado (2h antes)
10. ✅ Status apropriado para cada ação
11. ✅ Proteção para deletar bookings completadas

**Filtros disponíveis:**
- `?studentId=uuid`
- `?scheduleId=uuid`
- `?date=2025-10-28`
- `?status=CONFIRMED`
- `?bookingType=REGULAR`

**Exemplo - Marcar Presença:**
```bash
PATCH /api/bookings/{id}
Authorization: Bearer {token-instructor}
Content-Type: application/json

{
  "attended": true
}

// Status muda para COMPLETED automaticamente
```

**Exemplo - Cancelar Reserva:**
```bash
PATCH /api/bookings/{id}/cancel
Authorization: Bearer {token-client}
Content-Type: application/json

{
  "cancellationReason": "Imprevisto pessoal"
}

// ⚠️ Só pode cancelar até 2h antes da aula
```

**Regras de Acesso:**
- **CLIENT**: Só vê e gerencia suas próprias reservas
- **CLIENT**: Não pode marcar presença
- **INSTRUCTOR/ADMIN**: Veem todas as reservas do estúdio
- **INSTRUCTOR/ADMIN**: Podem marcar presença

---

## 🗄️ Dados do Seed

Após executar `npx prisma db seed`, o banco é populado com:

### Studio 1: Pilates Centro
```
Slug: pilates-centro
Plan: PREMIUM
Equipment: 15
Operating Days: MON-SAT (08:00-20:00)
```

**Usuários:**
| Nome | Email | Role | Senha |
|------|-------|------|-------|
| Maria Silva | maria@pilatescentro.com | ADMIN | senha123456 |
| Carlos Instrutor | carlos@pilatescentro.com | INSTRUCTOR | senha123456 |
| Ana Instrutora | ana@pilatescentro.com | INSTRUCTOR | senha123456 |
| João Cliente | joao@gmail.com | CLIENT | senha123456 |
| Paula Cliente | paula@gmail.com | CLIENT | senha123456 |
| Roberto Silva | roberto@gmail.com | CLIENT | senha123456 |

**Schedules (8 horários):**
- Carlos: 5 horários (SEG, QUA, SEX)
- Ana: 3 horários (TER, QUI, SAB)

**StudentPlans (3 planos):**
- João: 3x/semana (válido até 2025-11-01)
- Paula: 2x/semana (válido até 2025-11-15)
- Roberto: 5x/semana (ilimitado)

**Bookings (10 reservas):**
- João: 3 reservas (SEG, QUA, SEX)
- Paula: 2 reservas (TER, QUI)
- Roberto: 5 reservas (SEG, TER, QUA, QUI, SAB) - 1 já completada

### Studio 2: Pilates Zona Sul
```
Slug: pilates-zona-sul
Plan: STARTER
Equipment: 10
Operating Days: MON-FRI (07:00-19:00)
```

**Usuários:**
| Nome | Email | Role | Senha |
|------|-------|------|-------|
| Pedro Santos | pedro@pilateszonasul.com | ADMIN | senha123456 |
| Fernanda Instrutora | fernanda@pilateszonasul.com | INSTRUCTOR | senha123456 |
| Mariana Costa | mariana@gmail.com | CLIENT | senha123456 |
| Lucas Oliveira | lucas@gmail.com | CLIENT | senha123456 |

**Schedules (2 horários):**
- Fernanda: 2 horários (SEG, QUA)

**StudentPlans (1 plano):**
- Mariana: 3x/semana (válido até 2025-11-10)

**Bookings (2 reservas):**
- Mariana: 2 reservas (SEG, QUA)

---

## ⚖️ Validações e Regras de Negócio

### Multi-Tenancy (Isolamento)
```typescript
// Todos os dados são filtrados por studioId
where: {
  studioId: user.studioId, // Extraído do JWT
  // ... outros filtros
}
```

**Garantias:**
- ✅ User só acessa dados do seu estúdio
- ✅ ADMIN não pode ver outros estúdios
- ✅ Cross-studio queries são impossíveis

### Schedules - Conflitos de Horário

```typescript
// Exemplo: Schedule 1 e 2 conflitam?
Schedule 1: 09:00 - 10:00
Schedule 2: 09:30 - 10:30

// Overlap = true (09:30 está dentro de 09:00-10:00)
```

**Regra de sobreposição:**
```
overlap = (start1 < end2) AND (end1 > start2)
```

### Bookings - Limite Semanal

```typescript
// João tem plano: 3 aulas/semana
// Semana = Domingo a Sábado

// Bookings confirmadas na semana atual:
Week 2025-10-27 to 2025-11-02:
- SEG 28/10: 1 booking
- QUA 30/10: 1 booking
- SEX 01/11: 1 booking

// Total: 3/3 ✅
// Tentar criar 4ª booking na mesma semana: ❌ Erro 409
```

### Bookings - Prazo de Cancelamento

```typescript
// Aula: 2025-11-04 às 09:00
// canCancelUntil: 2025-11-04 às 07:00 (2h antes)

// Tentar cancelar às 08:00: ✅ OK
// Tentar cancelar às 07:30: ❌ Erro 400
```

### StudentPlans - Validação de Expiração

```typescript
// Plano:
startDate: 2025-10-01
endDate: 2025-11-01

// Hoje: 2025-10-28 → Plano válido ✅
// Hoje: 2025-11-02 → Plano expirado ❌
```

---

## 🐛 Troubleshooting

### Erro: "Unauthorized" (401)

```bash
# Causa: Token expirado ou inválido
# Solução: Fazer login novamente

curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"...","password":"...","studioSlug":"..."}'
```

### Erro: "Forbidden" (403)

```bash
# Causa: Role não tem permissão para o endpoint
# Exemplo: CLIENT tentando criar User

# Solução: Fazer login com role apropriada (ADMIN)
```

### Erro: "Aluno não possui plano ativo" (400)

```bash
# Causa: StudentPlan expirado ou não existe
# Solução: Criar/renovar plano

curl -X POST http://localhost:3000/api/student-plans \
  -H "Authorization: Bearer $TOKEN_ADMIN" \
  -H "Content-Type: application/json" \
  -d '{...}'
```

### Erro: "Não há vagas disponíveis" (409)

```bash
# Causa: maxCapacity do schedule já foi atingida
# Solução:
# 1. Escolher outro horário
# 2. Aguardar cancelamentos
# 3. ADMIN pode aumentar maxCapacity (se tiver equipment)
```

### Erro: "Aluno já atingiu o limite de aulas por semana" (409)

```bash
# Causa: classesPerWeek do plano foi excedido
# Exemplo: Plano 3x/semana, já tem 3 bookings confirmadas

# Solução:
# 1. Aguardar próxima semana
# 2. ADMIN pode ajustar plano (aumentar classesPerWeek)
```

### Erro: "A data é Terça-feira, mas o schedule é para Segunda" (400)

```bash
# Causa: dayOfWeek do schedule não corresponde à data
# Exemplo:
#   - Schedule.dayOfWeek = 1 (Segunda)
#   - Booking.date = 2025-11-05 (Terça)

# Solução: Usar data correta (2025-11-04 = Segunda)
```

### Erro: "Prazo para cancelamento expirado" (400)

```bash
# Causa: Tentando cancelar com menos de 2h de antecedência
# Solução: Contatar ADMIN para ajudar
```

### Servidor não inicia

```bash
# 1. Verificar se porta 3000 está livre
lsof -ti:3000 | xargs kill -9

# 2. Verificar se PostgreSQL está rodando
docker ps | grep pilates_postgres

# 3. Verificar conexão com banco
PGPASSWORD=1231aba1 psql -h localhost -U numa -d numa_new -c "SELECT 1;"

# 4. Regenerar Prisma Client
npx prisma generate

# 5. Restartar servidor
npm run start:dev
```

---

## 🔮 Próximos Passos

### Fase 8: MakeupCredits Module
```
Funcionalidades:
- Gerenciar créditos de reposição mensal
- Expiração automática (fim do mês)
- Integração com Bookings (tipo MAKEUP)
- Histórico de uso de créditos
```

### Fase 9: Availability Service
```
Funcionalidades:
- Cache com Redis para performance
- Cálculo de disponibilidade em tempo real
- API: GET /api/availability?date=2025-11-04
- Retorna slots disponíveis com vagas restantes
```

### Fase 10: Notifications Module
```
Funcionalidades:
- WebSocket para notificações real-time
- Push notifications (Expo)
- Lembretes de aula (24h antes, 2h antes)
- Notificação de cancelamento
```

### Fase 11: Waitlist Module
```
Funcionalidades:
- Lista de espera quando schedule está cheio
- Notificação automática quando vaga abre
- Priorização por ordem de inscrição
```

---

## 📚 Documentos Relacionados

- **[documentation.md](../documentation.md)** - Arquitetura geral e planejamento
- **[TESTING.md](./TESTING.md)** - Guia de testes (desatualizado, ver este documento)
- **[test.http](./test.http)** - Coleção de requests HTTP
- **[README.md](../README.md)** - Setup inicial do projeto

---

## 📊 Status do Projeto

| Módulo | Progresso | Endpoints | Testes |
|--------|-----------|-----------|--------|
| Studios | ✅ 100% | 5/5 | ✅ |
| Auth | ✅ 100% | 2/2 | ✅ |
| Users | ✅ 100% | 5/5 | ✅ |
| Schedules | ✅ 100% | 5/5 | ✅ |
| StudentPlans | ✅ 100% | 5/5 | ✅ |
| Bookings | ✅ 100% | 6/6 | ✅ |
| **Total** | **✅ 100%** | **28/28** | **✅** |

**Próximo milestone:** MakeupCredits Module

---

**Última atualização:** 2025-10-27
**Versão da API:** 1.0.0
**Mantenedor:** Time de Desenvolvimento
