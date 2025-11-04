#!/bin/bash
# Teste COMPLETO do Email Queue
set -e

BASE_URL="http://localhost:3000/api"

echo "🚀 TESTE COMPLETO - EMAIL QUEUE"
echo "================================"
echo ""

# Usar senha fornecida pelo usuário
echo "🔑 Usando senha fornecida..."
PASSWORD="senha123456"
echo "✅ Senha configurada"
echo ""

# Passo 1: Login
echo "🔑 Passo 1: Fazendo login..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"maria@pilatescentro.com\",
    \"password\": \"$PASSWORD\",
    \"studioSlug\": \"pilates-centro\"
  }")

echo "$LOGIN_RESPONSE" | grep -q "accessToken"
if [ $? -ne 0 ]; then
  echo "❌ Erro no login!"
  echo "$LOGIN_RESPONSE" | jq '.'
  exit 1
fi

TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.accessToken')
echo "✅ Login OK! Token obtido."
echo ""

# Passo 2: Listar bookings CONFIRMED
echo "📅 Passo 2: Listando bookings CONFIRMED..."
BOOKINGS=$(curl -s -X GET "$BASE_URL/bookings" \
  -H "Authorization: Bearer $TOKEN")

CONFIRMED_BOOKINGS=$(echo "$BOOKINGS" | jq '[.[] | select(.status == "CONFIRMED")]')
COUNT=$(echo "$CONFIRMED_BOOKINGS" | jq 'length')

echo "✅ Encontrados $COUNT bookings CONFIRMED"

if [ "$COUNT" -eq 0 ]; then
  echo ""
  echo "⚠️  Nenhum booking CONFIRMED para cancelar."
  echo "Vou criar um booking primeiro..."

  # Criar booking de teste
  SCHEDULES=$(curl -s "$BASE_URL/schedules" -H "Authorization: Bearer $TOKEN")
  SCHEDULE_ID=$(echo "$SCHEDULES" | jq -r '.[0].id')

  if [ "$SCHEDULE_ID" = "null" ]; then
    echo "❌ Não há schedules disponíveis para criar booking"
    exit 1
  fi

  CREATE_RESPONSE=$(curl -s -X POST "$BASE_URL/bookings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
      \"scheduleId\": \"$SCHEDULE_ID\",
      \"date\": \"2025-11-10\"
    }")

  BOOKING_ID=$(echo "$CREATE_RESPONSE" | jq -r '.id')
  echo "✅ Booking criado: $BOOKING_ID"
else
  # Pegar o primeiro booking CONFIRMED
  BOOKING_ID=$(echo "$CONFIRMED_BOOKINGS" | jq -r '.[0].id')
  BOOKING_DATE=$(echo "$CONFIRMED_BOOKINGS" | jq -r '.[0].date')

  echo ""
  echo "📋 Booking selecionado:"
  echo "   ID: $BOOKING_ID"
  echo "   Data: $BOOKING_DATE"
fi

echo ""
echo "🚫 Passo 3: Cancelando booking $BOOKING_ID..."
echo "   (Isso deve disparar o email via Queue)"
echo ""

CANCEL_RESPONSE=$(curl -s -X PATCH "$BASE_URL/bookings/$BOOKING_ID/cancel" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json")

echo "$CANCEL_RESPONSE" | jq '.'

echo ""
echo "✅ CANCELAMENTO EXECUTADO!"
echo ""
echo "🔍 AGORA VERIFIQUE:"
echo "================================"
echo ""
echo "1️⃣  LOGS DO SERVIDOR (no seu terminal):"
echo "   Procure por estas mensagens:"
echo "   [EmailService] Booking cancelled email enfileirado"
echo "   [EmailProcessor] Processando job de email: booking-cancelled"
echo "   [EmailProcessor] Email booking-cancelled enviado com sucesso"
echo ""
echo "2️⃣  MAILTRAP:"
echo "   Acesse: https://mailtrap.io"
echo "   Faça login"
echo "   Procure email com subject: 'Aula cancelada'"
echo "   Deve chegar em 5-10 segundos"
echo ""
echo "3️⃣  REDIS (opcional):"
echo "   Para ver jobs na fila: npm run bull-board"
echo ""
echo "================================"
