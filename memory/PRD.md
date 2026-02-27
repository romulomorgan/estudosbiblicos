# Portal de Estudo Bíblico Interativo - PRD

## Problem Statement
Plataforma de estudo bíblico interativo com estudos gratuitos e pagos, sistema de pagamento PIX manual, anotações pessoais, download, WhatsApp configurável e sistema de cupons de desconto.

## User Personas
- Cristãos brasileiros de 18 a 70+ anos
- Diversos níveis de familiaridade com tecnologia
- Interesse em aprofundar conhecimento bíblico

## Core Requirements (Status)
- ✅ Estudo 1 gratuito
- ✅ Campo "Estudo gratuito" no admin
- ✅ Etiqueta "GRATUITO" no card da biblioteca
- ✅ Áudio opcional por estudo
- ✅ Compra individual por estudo
- ✅ PIX com QR + copia e cola
- ✅ Upload comprovante
- ✅ Liberação manual pelo admin
- ✅ Anotações por estudo
- ✅ Download de estudos
- ✅ WhatsApp configurável pelo admin
- ✅ UX intuitiva (18 a 70+)
- ✅ Mensagem profissional pós-pagamento
- ✅ Admin compra estudos como usuário normal (sem acesso automático)
- ✅ **Sistema de Cupons de Desconto**

## What's Been Implemented

### Janeiro 2026 (Base)
- Backend FastAPI completo com autenticação JWT
- Sistema de pagamento PIX manual com upload de comprovante
- CRUD de estudos com campo is_free
- Sistema de anotações por estudo
- Download de estudos em TXT
- Botão WhatsApp em todas as páginas
- Painel administrativo completo
- Design clean, elegante e acessível

### Fevereiro 2026
- ✅ Mensagem profissional após envio de comprovante de pagamento
- ✅ WhatsApp configurável pelo admin (número + mensagem padrão)
- ✅ Nome da plataforma atualizado para "Portal de Estudo Bíblico Interativo"
- ✅ Admin não tem mais acesso automático a estudos pagos
- ✅ **Sistema de Cupons de Desconto completo:**
  - Cupons com desconto percentual OU valor fixo
  - Limite máximo de usos totais (opcional)
  - Limite máximo de usos por usuário (opcional)
  - Data de validade (opcional)
  - Toggle ativar/desativar cupom
  - Aplicação na página de pagamento antes do checkout
  - Exibição do valor original riscado e novo valor com desconto
- ✅ Testes automatizados: 31 testes passando (13 anteriores + 18 de cupons)

## Prioritized Backlog

### P0 (Concluído)
- ✅ Autenticação usuário
- ✅ CRUD estudos
- ✅ Pagamento PIX manual
- ✅ Anotações
- ✅ Admin panel
- ✅ Mensagem profissional pós-pagamento
- ✅ WhatsApp configurável
- ✅ Sistema de Cupons

### P1 (Próximo)
- Integração PIX real (API bancária)
- Player de áudio melhorado
- Notificações por email quando pagamento for aprovado

### P2 (Futuro)
- App mobile
- Grupos de estudo
- Comentários comunitários

## Admin Access
- Email: emgec.contato@gmail.com
- Senha: admin123

## Technical Stack
- **Frontend**: React + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Auth**: JWT Tokens

## Key API Endpoints
- `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- `/api/studies`, `/api/studies/{study_id}`
- `/api/payments`, `/api/payments/{id}/upload-receipt`
- `/api/admin/payments/{id}/approve`, `/api/admin/payments/{id}/reject`
- `/api/admin/pix-settings`, `/api/pix-info`
- `/api/admin/whatsapp-settings`, `/api/whatsapp-info`
- `/api/admin/coupons` (CRUD)
- `/api/coupons/apply` (validar e aplicar cupom)
- `/api/notes`, `/api/notes/study/{study_id}`
