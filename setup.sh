#!/bin/bash

echo "🚀 Setup Pilates App - MVP"
echo "================================"
echo ""

# Cores
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 1. Verificar Docker
echo -e "${BLUE}1. Verificando Docker...${NC}"
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker não encontrado. Por favor, instale o Docker primeiro.${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Docker instalado${NC}"
echo ""

# 2. Subir containers
echo -e "${BLUE}2. Iniciando PostgreSQL e Redis...${NC}"
docker-compose up -d
sleep 5
echo -e "${GREEN}✅ Containers iniciados${NC}"
echo ""

# 3. Verificar saúde dos containers
echo -e "${BLUE}3. Verificando saúde dos containers...${NC}"
docker ps --filter "name=pilates_postgres" --filter "name=pilates_redis" --format "table {{.Names}}\t{{.Status}}"
echo ""

# 4. Testar PostgreSQL
echo -e "${BLUE}4. Testando conexão PostgreSQL...${NC}"
if docker exec pilates_postgres pg_isready -U postgres > /dev/null 2>&1; then
    echo -e "${GREEN}✅ PostgreSQL conectado${NC}"
else
    echo -e "${RED}❌ PostgreSQL não está pronto${NC}"
fi
echo ""

# 5. Testar Redis
echo -e "${BLUE}5. Testando conexão Redis...${NC}"
REDIS_RESPONSE=$(docker exec pilates_redis redis-cli ping)
if [ "$REDIS_RESPONSE" = "PONG" ]; then
    echo -e "${GREEN}✅ Redis conectado${NC}"
else
    echo -e "${RED}❌ Redis não está pronto${NC}"
fi
echo ""

# 6. Verificar se backend existe
if [ ! -d "backend" ]; then
    echo -e "${BLUE}6. Criando projeto NestJS...${NC}"
    read -p "Deseja criar o projeto backend agora? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        npx @nestjs/cli new backend
        cd backend

        # Copiar .env
        cp ../.env.example .env
        echo -e "${GREEN}✅ .env criado${NC}"

        echo -e "${BLUE}Instalando dependências...${NC}"
        npm install @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt
        npm install @prisma/client bcrypt class-validator class-transformer
        npm install @nestjs/bull bull ioredis @nestjs/websockets socket.io
        npm install -D prisma @types/passport-jwt @types/bcrypt @types/node

        echo -e "${GREEN}✅ Dependências instaladas${NC}"

        echo -e "${BLUE}Inicializando Prisma...${NC}"
        npx prisma init
        echo -e "${GREEN}✅ Prisma inicializado${NC}"

        cd ..
    fi
else
    echo -e "${GREEN}✅ Pasta backend já existe${NC}"
fi
echo ""

echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}Setup concluído! 🎉${NC}"
echo -e "${GREEN}================================${NC}"
echo ""
echo "Próximos passos:"
echo "1. cd backend"
echo "2. Copiar schema.prisma (ver documentação)"
echo "3. npx prisma migrate dev --name init"
echo "4. npm run start:dev"
echo ""
echo "📚 Documentação completa: documentation.md"
