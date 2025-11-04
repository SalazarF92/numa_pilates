# 🏋️ Sistema Whitelabel de Agendamento - Pilates App

Sistema multi-tenant SaaS para gestão de agendamentos em estúdios de pilates.

## 🚀 Quick Start

### 1. Subir banco de dados (PostgreSQL + Redis)

```bash
# Iniciar containers
docker-compose up -d

# Verificar se estão rodando
docker ps

# Testar PostgreSQL
docker exec -it pilates_postgres psql -U postgres -d pilates_whitelabel -c "SELECT version();"

# Testar Redis
docker exec -it pilates_redis redis-cli ping
# Deve retornar: PONG
```

### 2. Setup do Backend (NestJS)

```bash
# Criar projeto
npx @nestjs/cli new backend
cd backend

# Copiar .env
cp ../.env.example .env

# Instalar dependências
npm install @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt
npm install @prisma/client bcrypt class-validator class-transformer
npm install @nestjs/bull bull ioredis @nestjs/websockets socket.io

# Dev dependencies
npm install -D prisma @types/passport-jwt @types/bcrypt @types/node

# Setup Prisma
npx prisma init

# Copiar schema.prisma (ver próximo passo)
```

### 3. Criar Migrations

```bash
# Gerar client do Prisma
npx prisma generate

# Criar primeira migration
npx prisma migrate dev --name init

# Abrir Prisma Studio (UI do banco)
npx prisma studio
# Acesse: http://localhost:5555
```

### 4. Rodar aplicação

```bash
# Desenvolvimento
npm run start:dev

# Acesse: http://localhost:3000
```

## 📁 Estrutura do Projeto

```
pilatesapp1.0/
├── backend/                  # API NestJS
│   ├── src/
│   │   ├── modules/
│   │   │   ├── studios/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── schedules/
│   │   │   ├── bookings/
│   │   │   └── prisma/
│   │   ├── common/
│   │   │   ├── guards/
│   │   │   ├── decorators/
│   │   │   └── interceptors/
│   │   └── config/
│   └── prisma/
│       └── schema.prisma
├── mobile/                   # App Expo (próximo passo)
├── docker-compose.yml
├── documentation.md
└── README.md
```

## 🗄️ Stack Tecnológico

- **Backend:** NestJS + TypeScript
- **Database:** PostgreSQL 15 + Prisma ORM
- **Cache/Queue:** Redis 7
- **Auth:** JWT + Passport
- **Validation:** class-validator

## 📚 Documentação Completa

Ver `documentation.md` para especificação completa do sistema.

## 🛠️ Comandos Úteis

### Docker
```bash
# Parar containers
docker-compose down

# Parar e limpar volumes (CUIDADO: apaga dados)
docker-compose down -v

# Ver logs
docker-compose logs -f postgres
docker-compose logs -f redis
```

### Prisma
```bash
# Gerar client após mudanças no schema
npx prisma generate

# Criar migration
npx prisma migrate dev --name nome_da_migration

# Aplicar migrations em produção
npx prisma migrate deploy

# Resetar banco (CUIDADO: apaga tudo)
npx prisma migrate reset

# Seed
npx prisma db seed
```

### NestJS
```bash
# Criar módulo
nest g module modules/nome

# Criar controller
nest g controller modules/nome --no-spec

# Criar service
nest g service modules/nome --no-spec

# Build
npm run build

# Testes
npm run test
```

## 🔐 Variáveis de Ambiente

Copie `.env.example` para `.env` e ajuste conforme necessário.

## 📝 Status do Desenvolvimento

- [x] Setup Docker (PostgreSQL + Redis)
- [x] Setup NestJS
- [x] Prisma Schema
- [ ] Módulo Studios
- [ ] Módulo Auth
- [ ] Módulo Users
- [ ] Módulo Schedules
- [ ] Módulo Bookings
- [ ] Sistema de Cache (Redis)
- [ ] Sistema de Notificações (Socket.io)
- [ ] Mobile App (Expo)

## 👨‍💻 Desenvolvedor

Sistema em desenvolvimento - MVP 3-4 meses
