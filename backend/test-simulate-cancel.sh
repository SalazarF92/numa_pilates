#!/bin/bash

# Script para simular cancelamento de booking e testar notificações
# Como usar: chmod +x test-simulate-cancel.sh && ./test-simulate-cancel.sh

BASE_URL="http://localhost:3000/api"
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmM2JkYTlkZS01MWFmLTQ1Y2UtOTdlNi1lODU1YTE3MThlZTEiLCJlbWFpbCI6ImpvYW9AZ21haWwuY29tIiwic3R1ZGlvSWQiOiIxMDNhMmE1Yy00YzlkLTRhYjgtYThiYy0yNjliNThjNDNiNzYiLCJyb2xlIjoiQ0xJRU5UIiwiaWF0IjoxNzYxNTg1MzY3LCJleHAiOjE3NjIxOTAxNjd9.npxdHL1TLPt8KZWWX4eGYdHjEhhiDczde9oBubMctbo"

echo "🧪 Teste de Cancelamento de Booking"
echo "===================================="
echo ""
echo "⚠️  INSTRUÇÕES:"
echo "1. Abra outro terminal e rode: node test-socket.js"
echo "2. Aguarde conectar ao socket"
echo "3. Volte aqui e pressione ENTER para continuar"
read -p ""

echo ""
echo "📋 Listando bookings do usuário..."
BOOKINGS=$(curl -s -X GET \
  "${BASE_URL}/bookings/student" \
  -H "Authorization: Bearer ${TOKEN}")

echo "$BOOKINGS" | python3 -m json.tool

# Extrai o primeiro booking ID (ajuste se necessário)
BOOKING_ID=$(echo "$BOOKINGS" | python3 -c "import sys, json; data = json.load(sys.stdin); print(data[0]['id'] if len(data) > 0 else '')" 2>/dev/null)

if [ -z "$BOOKING_ID" ]; then
  echo ""
  echo "❌ Nenhum booking encontrado para este usuário"
  echo "💡 Crie um booking antes de testar o cancelamento"
  exit 1
fi

echo ""
echo "🎯 Booking selecionado: $BOOKING_ID"
echo ""
read -p "Pressione ENTER para CANCELAR este booking..."

echo ""
echo "🚫 Cancelando booking..."
CANCEL_RESULT=$(curl -s -X PATCH \
  "${BASE_URL}/bookings/${BOOKING_ID}/cancel" \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Content-Type: application/json")

echo "$CANCEL_RESULT" | python3 -m json.tool

echo ""
echo "✅ Cancelamento enviado!"
echo "📡 Verifique o terminal do test-socket.js"
echo "   Você deve ver:"
echo "   - 🚫 NOTIFICAÇÃO: Aula cancelada (para admins)"
echo "   - ✨ NOTIFICAÇÃO: Vaga disponível (para clientes)"
echo ""
