# Plano de Implementação: Agendamento Conversacional 100% via WhatsApp

Este documento apresenta o plano detalhado para automatizar o fluxo de confirmação e agendamento de retornos preventivos do CRM VetTutor integrado ao ERP Vertis, utilizando mensagens interativas e controle de estado em tempo real.

---

## 🗺️ Visão Geral do Fluxo Conversacional

```mermaid
sequenceDiagram
    autonumber
    actor Tutor as "Tutor (WhatsApp)"
    participant VT as "VetTutor CRM"
    participant EV as "Evolution API"
    participant VS as "Vertis API"

    VT->>EV: Dispara Lembrete Preventivo (Botões ou Texto)
    EV->>Tutor: "Envia WhatsApp: 'Confirmar ou Desistir?'"
    
    alt Tutor Desiste
        Tutor->>EV: "Clica em 'Desistir' ou digita 'Não quero'"
        EV->>VT: Webhook: Resposta Recebida
        VT->>VT: Atualiza Retorno para CANCELLED (desistência)
        VT->>EV: Envia mensagem amigável de encerramento
        EV->>Tutor: "Tudo bem! Se precisar, fale conosco."
    else Tutor Confirma
        Tutor->>EV: "Clica em 'Confirmar' ou digita 'Sim'"
        EV->>VT: Webhook: Resposta Recebida
        VT->>VT: Atualiza Retorno para AWAITING_SLOT
        VT->>VS: Consulta Agendas Livres (Unidade + Procedimento)
        VS-->>VT: Retorna slots disponíveis
        VT->>VT: Gera opções (Ex: 1, 2, 3)
        VT->>EV: Envia slots formatados para o Tutor
        EV->>Tutor: "Qual melhor período? [1] Qui Manhã, [2] Sex Tarde..."
        
        Tutor->>EV: "Responde com a opção (Ex: '1')"
        EV->>VT: Webhook: Opção Recebida
        VT->>VT: Valida opção e entra em estado RESERVING
        
        VT->>VS: Solicita Reserva Temporária do slot
        VS-->>VT: Pré-reserva efetuada (Bloqueio 60s)
        
        VT->>EV: Envia mensagem de confirmação final do período
        EV->>Tutor: "Perfeito! Pré-reservado. Confirmar para [Pet]?"
        
        Tutor->>EV: "Confirmação Final ('Sim' / 'OK')"
        EV->>VT: Webhook: Confirmação Recebida
        
        alt Dentro de 60 segundos
            VT->>VS: Confirma agendamento em definitivo
            VS-->>VT: Agendamento Confirmado no ERP
            VT->>VT: Status = ACKNOWLEDGED (ROI Garantido)
            VT->>EV: Envia mensagem de sucesso
            EV->>Tutor: "Confirmado! Agendado para data X, período Y. 🐾"
        else Expirou (Timeout > 60s)
            VT->>VS: Libera slot (Rollback)
            VT->>EV: Envia mensagem de tempo esgotado
            EV->>Tutor: "Tempo limite de 60s esgotado. Deseja ver os horários novamente?"
        end
    end
```

### 📝 Descrição Detalhada do Fluxo Passo a Passo:

1. **Disparo do Lembrete:** O VetTutor inicia o contato via WhatsApp apresentando os detalhes do retorno preventivo do Pet e dois botões interativos: **[Confirmar]** ou **[Desistir]**.
2. **Caminho 1: Tutor Desiste:** Ao clicar em desistir ou responder que não quer, o sistema capta a resposta, marca o retorno como **Cancelado** (para não inflar métricas) e encerra o atendimento com cortesia.
3. **Caminho 2: Tutor Confirma:** Ao manifestar interesse, o VetTutor muda a conversa para a etapa de escolha de horários:
   * O backend faz uma requisição em tempo real à API do Vertis consultando os horários/períodos livres para aquele tipo de procedimento e unidade operacional.
   * O chatbot responde listando até 3 opções de períodos (ex: `[1] Quinta de manhã`, `[2] Sexta de tarde`).
4. **Escolha da Opção:** O tutor responde digitando o número correspondente (ex: `"2"`).
5. **Pré-Reserva (Bloqueio de 60s):** O VetTutor faz uma requisição ao Vertis solicitando o bloqueio temporário daquele período na agenda para evitar que a recepção ou outro tutor agende no mesmo instante.
6. **Confirmação Final:** O sistema avisa que o horário está reservado e pede um "Sim" ou "OK" final do tutor.
7. **Fechamento e Sucesso:** 
   * Se o tutor confirmar em **até 60 segundos**, o VetTutor efetiva o agendamento em definitivo no Vertis, marca o retorno como **Confirmado** (atualiza o ROI no dashboard) e envia o comprovante de agendamento.
   * Se passar de 60 segundos, a pré-reserva expira, o slot é liberado no Vertis, e o tutor é convidado a solicitar novos horários.


---

## 🛠️ Recursos e Pré-requisitos Necessários

Para tirar este fluxo do papel, precisaremos de:

### 1. APIs do Vertis (Contrato de Integração)
* **`GET /agendas/disponiveis`**: Busca horários/períodos livres passando:
  * `codUnidOper` (Filial correspondente)
  * `procedimento` (Vacina, Consulta, etc.)
  * `dataInicio` / `dataFim` (Janela de vencimento do retorno)
* **`POST /agendas/reservar`**: Bloqueia temporariamente um slot na agenda por 60 segundos para evitar conflitos (double-booking).
* **`POST /agendas/confirmar`**: Efetiva a reserva temporária no Vertis.
* **`POST /agendas/cancelar-reserva`**: Libera o slot caso o tutor não confirme dentro dos 60 segundos.

### 2. Evolution API (Configuração)
* **Webhook de Entrada (Inbound Message Webhook)**: Configurado na instância do WhatsApp para enviar todas as respostas recebidas do tutor de volta para o backend do VetTutor (`POST /api-backend/webhooks/whatsapp`).
* **Mensagens Interativas (Buttons / List Messages)**: Recursos para enviar botões físicos de "Confirmar" e "Desistir" em vez de apenas texto simples (aumenta a conversão e evita erros de digitação).

---

## 📋 Plano de Implementação em 5 Etapas

### 🚀 Etapa 1: Infraestrutura de Controle de Sessão (State Machine)
Como o fluxo é assíncrono e depende do tempo de resposta do tutor, o banco de dados precisa guardar em qual "passo" da conversa cada pessoa está.

1. **Alteração do Schema no Prisma (`schema.prisma`):**
   * Criação do modelo `ChatSession` para rastrear as sessões ativas do chatbot.
   ```prisma
   model ChatSession {
     id           String   @id @default(uuid()) @db.Uuid
     retornoId    String   @db.Uuid
     phone        String   // Telefone do Tutor
     currentState String   // AWAITING_CONFIRMATION, AWAITING_SLOT, RESERVED, COMPLETED
     slotsData    Json?    // Guarda os horários temporários gerados para essa sessão
     selectedSlot Json?    // Guarda o slot pré-reservado
     reservedAt   DateTime? // Timestamp do início do bloqueio de 60s
     createdAt    DateTime @default(now())
     updatedAt    DateTime @updatedAt
   }
   ```
2. **Atualização dos Status de Retorno:**
   * Garantir que novos status de funil (ex: `AWAITING_SLOT`) estejam mapeados corretamente.

---

### 📥 Etapa 2: Implementação do Endpoint de Webhook (O "Cérebro" do Chatbot)
Criar o endpoint no backend que escuta a Evolution API e decide qual mensagem enviar com base na etapa atual do usuário.

1. **Endpoint `POST /api/webhooks/whatsapp`:**
   * Validar se a mensagem é do tipo texto ou clique em botão.
   * Identificar o cliente associando o número de telefone (`phone`) a uma `ChatSession` ativa.
2. **Interpretador de Respostas:**
   * Se estado = `AWAITING_CONFIRMATION` e respondeu "Sim/Confirmar" → Avança de estado, chama a API do Vertis, gera as opções e envia a lista.
   * Se estado = `AWAITING_SLOT` e digitou uma opção válida (ex: "2") → Faz a pré-reserva no Vertis, armazena os dados da reserva na sessão, altera estado para `RESERVED` e envia a confirmação.

---

### 🏥 Etapa 3: Integração das APIs Vertis
Codificar o cliente de integração (Service) que conversa diretamente com as APIs do cliente.

1. **`src/modules/vertis/vertis.client.ts`:**
   * Métodos para buscar slots, solicitar bloqueio temporário e confirmar.
   * Tratamento de falhas: se o Vertis estiver fora do ar, enviar automaticamente um alerta ao Tutor informando que a recepção entrará em contato manual.

---

### ⏳ Etapa 4: Motor de Timeout & Confirmação Rápida (60 segundos)
Garantir que se o tutor demorar mais de 60 segundos após a pré-reserva, o slot seja devolvido para o Vertis.

1. **Opção A (Fila de Atraso - Recomendada para Produção):**
   * Uso de **BullMQ / Redis** para agendar um job de verificação de timeout em background daqui a 60 segundos.
2. **Opção B (Event-Driven / Sem Redis):**
   * Ao processar a confirmação final do tutor, o backend verifica o delta de tempo (`now() - session.reservedAt`). Se for `> 60 segundos`, cancela a transação e notifica o tutor que expirou, reiniciando o fluxo.

---

### 🎨 Etapa 5: Interface de Monitoramento no Frontend (CRM Dashboard)
A clínica precisa de visibilidade em tempo real sobre o chatbot para intervenção manual se necessário.

1. **Visualização de Sessões Ativas:**
   * Exibir na listagem de campanhas quem está "No Chatbot" e qual o status da sessão (ex: "Escolhendo Horário", "Aguardando Confirmação").
2. **Assumir Controle Manual:**
   * Botão "Pausar Chatbot" que interrompe o processamento automático para que a recepcionista digite livremente no WhatsApp.

---

## 📈 Benefícios desse Modelo

1. **Sem Fricção:** O tutor não precisa baixar aplicativos, fazer login ou acessar portais web. Ele resolve tudo no app de mensagens que já usa diariamente.
2. **Redução de No-Shows:** A facilidade de reagendar ou desistir pelo WhatsApp limpa a agenda ociosa da clínica com antecedência.
3. **Escalabilidade:** Um único número de atendimento pode gerenciar centenas de confirmações simultâneas sem ocupar tempo das recepcionistas ao telefone.
4. **Segurança de Agendamento:** O pré-bloqueio de 60s evita o problema clássico de duas pessoas tentarem agendar o mesmo horário ao mesmo tempo.
