#!/bin/bash
# Script manual de teste Email Queue
set -e

BASE_URL="http://localhost:3000/api"

echo "🔧 TESTE EMAIL QUEUE - MANUAL"
echo "================================"
echo ""

# Passo 1: Login
echo "🔑 Passo 1: Fazendo login..."
echo "Digite a senha para maria@pilatescentro.com:"
read -s PASSWORD

LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"maria@pilatescentro.com\",
    \"password\": \"$PASSWORD\",
    \"studioSlug\": \"pilates-centro\"
  }")

echo "$LOGIN_RESPONSE" | grep -q "access_token"
if [ $? -ne 0 ]; then
  echo "❌ Erro no login!"
  echo "$LOGIN_RESPONSE"
  exit 1
fi

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)
echo "✅ Login OK! Token obtido."
echo ""

# Passo 2: Listar bookings
echo "📅 Passo 2: Listando bookings..."
BOOKINGS=$(curl -s -X GET "$BASE_URL/bookings" \
  -H "Authorization: Bearer $TOKEN")

echo "$BOOKINGS" | jq '.' > /tmp/bookings.json
CONFIRMED_BOOKINGS=$(echo "$BOOKINGS" | jq '[.[] | select(.status == "CONFIRMED")]')
COUNT=$(echo "$CONFIRMED_BOOKINGS" | jq 'length')

echo "✅ Encontrados $COUNT bookings CONFIRMED"

if [ "$COUNT" -eq 0 ]; then
  echo "⚠️  Nenhum booking CONFIRMED para cancelar."
  echo "Crie um booking primeiro ou use outro status."
  exit 0
fi

# Mostrar o primeiro booking
FIRST_BOOKING=$(echo "$CONFIRMED_BOOKINGS" | jq '.[0]')
BOOKING_ID=$(echo "$FIRST_BOOKING" | jq -r '.id')
BOOKING_DATE=$(echo "$FIRST_BOOKING" | jq -r '.date')

echo ""
echo "📋 Booking selecionado para cancelamento:"
echo "   ID: $BOOKING_ID"
echo "   Data: $BOOKING_DATE"
echo ""
read -p "❓ Deseja cancelar este booking? (s/n): " CONFIRM

if [ "$CONFIRM" != "s" ]; then
  echo "❌ Cancelamento abortado pelo usuário."
  exit 0
fi

# Passo 3: Cancelar booking
echo ""
echo "🚫 Passo 3: Cancelando booking..."
CANCEL_RESPONSE=$(curl -s -X PATCH "$BASE_URL/bookings/$BOOKING_ID/cancel" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json")

echo "$CANCEL_RESPONSE" | jq '.'

echo ""
echo "✅ TESTE COMPLETO!"
echo ""
echo "🔍 PRÓXIMOS PASSOS:"
echo "1. Verifique os logs do servidor (procure por 'EmailService' e 'EmailProcessor')"
echo "2. Acesse Mailtrap: https://mailtrap.io"
echo "3. O email deve aparecer em 5-10 segundos"
echo ""
echo "📧 Logs esperados:"
echo "   [EmailService] Booking cancelled email enfileirado para maria@pilatescentro.com"
echo "   [EmailProcessor] Processando job de email: booking-cancelled"
echo "   [EmailProcessor] Email booking-cancelled enviado com sucesso para maria@pilatescentro.com"
