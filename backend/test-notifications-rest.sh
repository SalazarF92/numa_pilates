#!/bin/bash

# Script de teste para os endpoints REST de notificações
# Como usar: chmod +x test-notifications-rest.sh && ./test-notifications-rest.sh

BASE_URL="http://localhost:3000/api"
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmM2JkYTlkZS01MWFmLTQ1Y2UtOTdlNi1lODU1YTE3MThlZTEiLCJlbWFpbCI6ImpvYW9AZ21haWwuY29tIiwic3R1ZGlvSWQiOiIxMDNhMmE1Yy00YzlkLTRhYjgtYThiYy0yNjliNThjNDNiNzYiLCJyb2xlIjoiQ0xJRU5UIiwiaWF0IjoxNzYxNTg1MzY3LCJleHAiOjE3NjIxOTAxNjd9.npxdHL1TLPt8KZWWX4eGYdHjEhhiDczde9oBubMctbo"

echo "🧪 Testes de Endpoints de Notificações"
echo "========================================"
echo ""

# Teste 1: Listar notificações
echo "📋 Teste 1: GET /notifications (listar todas, limit 10)"
curl -s -X GET \
  "${BASE_URL}/notifications?limit=10" \
  -H "Authorization: Bearer ${TOKEN}" \
  | python3 -m json.tool

echo ""
echo "---"
echo ""

# Teste 2: Contar não lidas
echo "🔢 Teste 2: GET /notifications/unread/count"
curl -s -X GET \
  "${BASE_URL}/notifications/unread/count" \
  -H "Authorization: Bearer ${TOKEN}" \
  | python3 -m json.tool

echo ""
echo "---"
echo ""

# Teste 3: Listar não lidas
echo "🔔 Teste 3: GET /notifications/unread"
curl -s -X GET \
  "${BASE_URL}/notifications/unread" \
  -H "Authorization: Bearer ${TOKEN}" \
  | python3 -m json.tool

echo ""
echo "---"
echo ""

# Teste 4: Marcar como lida (ajuste o ID)
echo "✅ Teste 4: PATCH /notifications/:id/read"
echo "⚠️  ATENÇÃO: Ajuste o NOTIFICATION_ID abaixo se quiser testar este endpoint"
# NOTIFICATION_ID="cole-um-uuid-aqui"
# curl -s -X PATCH \
#   "${BASE_URL}/notifications/${NOTIFICATION_ID}/read" \
#   -H "Authorization: Bearer ${TOKEN}" \
#   | python3 -m json.tool

echo "❌ Teste ignorado (ajuste NOTIFICATION_ID no script)"
echo ""
echo "---"
echo ""

# Teste 5: Marcar todas como lidas
echo "✅ Teste 5: PATCH /notifications/read-all"
echo "⚠️  Descomente se quiser marcar TODAS as notificações como lidas"
# curl -s -X PATCH \
#   "${BASE_URL}/notifications/read-all" \
#   -H "Authorization: Bearer ${TOKEN}" \
#   | python3 -m json.tool

echo "❌ Teste ignorado (descomente no script para executar)"
echo ""
echo "---"
echo ""

echo "✅ Testes concluídos!"
