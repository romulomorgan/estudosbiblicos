# Portal de Estudo Bíblico Interativo - PRD

## Visão Geral
Plataforma de estudos bíblicos onde um administrador pode gerenciar conteúdo. Sistema de pagamento manual via PIX com aprovação do admin.

## Requisitos Funcionais - Todos Implementados ✅

### Core Platform
- [x] Plataforma de estudos com gerenciamento admin
- [x] Estudos gratuitos e pagos
- [x] Sistema de pagamento PIX manual com QR Code
- [x] UX intuitiva para ampla faixa etária

### Sistema de Pagamento
- [x] Admin configura dados do PIX (chave, beneficiário, QR Code)
- [x] QR Code aparece na página de compra
- [x] Usuário faz upload do comprovante
- [x] Admin aprova manualmente o acesso

### UI/UX Otimizada
- [x] Tipografia grande e legível
- [x] Botões grandes e acessíveis
- [x] Espaçamento confortável
- [x] Alto contraste
- [x] Design elegante, moderno e leve
- [x] Mobile-first responsivo

## Arquitetura Técnica

### Stack
- Frontend: React + Tailwind CSS + Shadcn/UI
- Backend: FastAPI (Python)
- Database: MongoDB
- Auth: JWT via Bearer Token + Axios Interceptor

### Correções Importantes Aplicadas

1. **QR Code no Admin e Página de Compra**
   - Adicionada função `getImageUrl()` para construir URLs completas de imagens
   - Corrigido nome do campo: `qr_code_image` (não `qr_code_url`)

2. **Axios Authentication**
   - Adicionado interceptor global em `index.js` para sempre enviar token do localStorage
   - Evita problemas de timing entre AuthContext e componentes

3. **BuyPage Race Conditions**
   - Corrigido uso de slug vs ID real do estudo
   - Adicionado guard `fetchingData` para evitar múltiplas execuções
   - Aguarda `authLoading` antes de fazer requisições

4. **Slugs no MongoDB**
   - Corrigido estudos sem slug no banco de dados

## API Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- Studies: `/api/studies`, `/api/studies/{id}`, `/api/studies/{id}/access`
- Payments: `/api/payments`, `/api/payments/{id}/upload-receipt`, `/api/payments/{id}/approve`
- Settings: `/api/settings/pix`, `/api/admin/pix-settings`, `/api/admin/pix-settings/upload-qrcode`
- Coupons: `/api/coupons`, `/api/coupons/{code}/apply`
- Notes: `/api/notes`, `/api/notes/study/{id}`

## Estudos Disponíveis
1. **COMPORTAMENTO CRISTÃO BASEADO NA DOUTRINA EVANGÉLICA** - GRATUITO
2. **Introdução ao Estudo Bíblico** - GRATUITO
3. **Os Salmos: Poesia e Adoração** - R$ 9,90
4. **O Sermão do Monte** - R$ 39,90

## Histórico

### 2026-12-XX (Atual)
- [x] **BUG FIX CRÍTICO - Sistema de Quiz**: Corrigido bug onde o quiz sempre retornava 0% de pontuação
  - **Problema 1**: A regex `/^([A-D])[\)\.]?\s*(.+)/i` era muito permissiva - perguntas como "A Bíblia é..." eram detectadas como opção
  - **Problema 2**: Estudos com emojis numéricos (1️⃣, 2️⃣, etc.) não eram parseados corretamente
  - **Solução**: 
    1. Regex corrigida para EXIGIR `)` ou `.` após a letra da opção
    2. Adicionado suporte para emojis numéricos no parser de perguntas E no parser de gabarito
  - **Resultado**: Todos os formatos de quiz agora funcionam corretamente
  - Arquivo modificado: `/app/frontend/src/pages/StudyReaderPage.js`

- [x] **NOVA FUNCIONALIDADE - Compartilhar Conquista nas Redes Sociais**
  - Após completar o quiz com sucesso (≥60%), aparece botão "Compartilhar Conquista"
  - **Redes sociais disponíveis:**
    - WhatsApp (compartilha mensagem + link)
    - Facebook (compartilha no feed)
    - Instagram (copia texto para colar)
    - TikTok (copia texto para colar)
    - Copiar Link (copia mensagem completa para qualquer lugar)
  - **Mensagem de compartilhamento**: "🎓 Parabéns! Concluí o estudo '[Nome]' no Portal de Estudo Bíblico e recebi meu certificado! Venha estudar você também!"
  - Funciona tanto para estudos GRATUITOS quanto PAGOS
  - Para estudos pagos, aparece junto com o botão de baixar certificado
  - Arquivo modificado: `/app/frontend/src/pages/StudyReaderPage.js`

- [x] **NOVA FUNCIONALIDADE - Página de Convite para Novos Usuários**
  - Link compartilhado leva para `/convite/{slug}?by={nome}&ref={userId}`
  - **Página mostra:**
    - Badge "Certificado de Conclusão"
    - Mensagem "🎉 [Nome] concluiu este estudo!"
    - "E foi aprovado no teste de conhecimento..."
    - Capa do estudo com badge (GRATUITO ou valor)
    - Título, descrição e informações do estudo
    - CTA "Venha conhecer a plataforma!" com benefícios
    - Botão grande "Criar minha conta grátis"
    - Link para login se já tem conta
  - **Fluxo**: Visitante clica → Vê prévia → Se cadastra → Acessa plataforma
  - Arquivos criados: `/app/frontend/src/pages/InvitePage.js`
  - Rota adicionada: `/convite/:studySlug` em `App.js`
  - Endpoint criado: `GET /api/studies/by-slug/{slug}` em `server.py`

- [x] **NOVA FUNCIONALIDADE - Sistema de Indicação com Desconto (10%)**
  - **Como funciona:**
    1. Usuário A compartilha link de indicação (inclui `ref={userId}`)
    2. Usuário B clica no link e se cadastra através da página de convite
    3. Usuário A ganha automaticamente 10% de desconto
    4. Desconto pode ser usado na compra de qualquer estudo pago
  - **Na página de compra (BuyPage):**
    - Mostra "Você tem X desconto(s) de indicação!"
    - Lista os descontos disponíveis (mostra quem foi indicado)
    - Ao clicar, aplica o desconto e mostra preço riscado + novo valor
    - Pode remover desconto se mudar de ideia
    - Ao enviar comprovante, marca o desconto como usado
  - **Características:**
    - 10% de desconto por indicação
    - Descontos acumulam (5 indicações = 5 descontos de 10%)
    - Um desconto por compra
  - **Endpoints criados:**
    - `GET /api/referral/discounts` - Lista descontos do usuário
    - `POST /api/referral/use-discount` - Marca desconto como usado
  - **Banco de dados - novos campos:**
    - `referral_discounts[]` no usuário (lista de descontos disponíveis)
    - `referred_by` no usuário (ID de quem indicou)
  - Arquivos modificados: `AuthContext.js`, `RegisterPage.js`, `BuyPage.js`, `StudyReaderPage.js`, `InvitePage.js`, `server.py`

- [x] **NOVA FUNCIONALIDADE - Sistema de Indicação Expandido (para todos os usuários)**
  - **Qualquer usuário cadastrado pode indicar** (não precisa completar quiz)
  - **Card "Indique e Ganhe 10% de Desconto!"** aparece em:
    - Dashboard (AppPage) - logo após o menu principal
    - Perfil do usuário (ProfilePage) - após estatísticas
  - **Mostra:**
    - Estatísticas: "X Pessoas indicadas" e "X Descontos disponíveis"
    - Botões de compartilhamento: WhatsApp, Facebook, Instagram, TikTok, Copiar Link
    - Link para ver detalhes dos descontos
  - **Página de convite genérica** (`/convite?by={nome}&ref={userId}`):
    - Não precisa de estudo específico
    - Mostra "{Nome} te convidou!"
    - Lista benefícios da plataforma
    - **NOVO: Prévia dos 3 últimos estudos estilo Netflix mini cards**
      - Mostra capa, título e badge (Grátis/Preço)
      - Efeito hover com seta
      - Ao clicar vai para cadastro
    - CTA para cadastro
  - **Componente criado:** `/app/frontend/src/components/ReferralCard.js`
  - **Rota adicionada:** `/convite` (sem studySlug) em `App.js`

### 2026-02-28 / 2026-03-01
- [x] Corrigido QR Code não aparecendo no admin
- [x] Corrigido QR Code não aparecendo na página de compra
- [x] Corrigido página de compra em branco (auth + race conditions)
- [x] Adicionado axios interceptor global para autenticação
- [x] Corrigido slugs faltando no MongoDB
- [x] Sistema de Quiz de múltipla escolha com correção automática
- [x] Admin tem acesso gratuito a todos os estudos pagos
- [x] Toggle de áudio por estudo no painel admin
- [x] Testes E2E completos (100% aprovados)
- [x] Badge de preço movido para fora da imagem de capa na biblioteca
- [x] Botão "Copiar Conteúdo" no formulário de estudo admin
- [x] **Sistema de Banner de Campanha**: Admin pode criar banners promocionais com imagem, título, descrição e link que aparecem na página de leitura dos estudos
- [x] Corrigido erro do Sonner (toast) - removida dependência do next-themes
- [x] **Sistema de Sugestões**: Usuários podem enviar sugestões de temas para novos estudos. Admin visualiza todas as sugestões com nome, email, data e pode marcar como lida ou excluir
- [x] **Sistema de Certificados de Conclusão**: Usuários que completam o quiz de um estudo pago com nota >= 60% podem baixar um certificado em PDF personalizado com seu nome, título do estudo, data e código de verificação
- [x] Corrigido parser de quiz para suportar formato de array sem numeração
- [x] **Sistema de Devocional**: Admin pode criar um devocional com título, versículo bíblico, referência e reflexão. Aparece na homepage pública e na área do usuário quando habilitado
- [x] **Vitrine de Estudos (Netflix Style)**: Homepage exibe 3 capas de estudos em destaque. Modo automático (últimos 3) ou manual (toggle "Destacar na Home" no estudo)
- [x] **Dashboard de Relatórios**: Nova aba "Relatórios" no admin com receita total/mensal, quantidade de usuários, estudos mais vendidos, estudos mais concluídos, certificados emitidos, sugestões e pagamentos pendentes
- [x] **Sistema de Assinatura (PRONTO, DESATIVADO)**: Nova aba "Assinatura" no admin com:
  - Toggle para ativar/desativar modo assinatura
  - Preços configuráveis: Trimestral, Semestral, Anual
  - Lista de assinantes ativos
  - Botão para adicionar assinante manualmente (após aprovar PIX)
  - Lógica de acesso: assinante acessa todos os estudos pagos
  - Estudos gratuitos continuam gratuitos

### Anteriormente
- [x] UI/UX otimizada (tipografia, botões, espaçamento)
- [x] Sistema completo de cupons
- [x] Homepage pública e fluxo de auth
- [x] Biblioteca e leitor redesenhados
- [x] Painel flutuante de notas
- [x] Estudo gratuito "Comportamento Cristão" criado

## Credenciais de Teste
- Admin: emgec.contato@gmail.com / admin123
- Usuário: maria@teste.com / senha123

## Backlog Futuro
- [ ] P1: Refatorar server.py em módulos
- [ ] P2: Relatórios de vendas no admin
