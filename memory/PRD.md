# Portal de Estudo Bíblico Interativo - PRD

## Problem Statement
Plataforma de estudo bíblico interativo com estudos gratuitos e pagos, sistema de pagamento PIX manual, anotações pessoais, download e WhatsApp configurável.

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

### Fevereiro 2026 (Atual)
- ✅ Mensagem profissional após envio de comprovante de pagamento
- ✅ WhatsApp configurável pelo admin (número + mensagem padrão)
- ✅ Nome da plataforma atualizado para "Portal de Estudo Bíblico Interativo"
- ✅ Admin não tem mais acesso automático a estudos pagos (deve comprar como usuário normal)
- ✅ Testes automatizados: 13/13 backend tests passando

## Prioritized Backlog

### P0 (Concluído)
- ✅ Autenticação usuário
- ✅ CRUD estudos
- ✅ Pagamento PIX manual
- ✅ Anotações
- ✅ Admin panel
- ✅ Mensagem profissional pós-pagamento
- ✅ WhatsApp configurável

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
- `/api/notes`, `/api/notes/study/{study_id}`
