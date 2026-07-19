import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { AiConversationType, AiMessageRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EmailWriterDto } from './dto/email-writer.dto';
import { ProposalGeneratorDto } from './dto/proposal-generator.dto';
import { SalesCoachDto } from './dto/sales-coach.dto';
import { MeetingSummaryDto } from './dto/meeting-summary.dto';
import { AiChatDto } from './dto/ai-chat.dto';

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

@Injectable()
export class AiService {
  private client: OpenAI | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private getClient(): OpenAI {
    const apiKey = this.config.get<string>('openaiApiKey');
    if (!apiKey) {
      throw new BadRequestException(
        'AI features are not configured yet: set OPENAI_API_KEY (or a free provider key) in the server .env file',
      );
    }
    const baseURL = this.config.get<string>('ai.baseUrl');
    if (!this.client) this.client = new OpenAI({ apiKey, ...(baseURL ? { baseURL } : {}) });
    return this.client;
  }

  private async complete(messages: ChatMessage[]): Promise<string> {
    const client = this.getClient();
    const model = this.config.get<string>('ai.model') ?? 'gpt-4o-mini';

    const response = await client.chat.completions.create({ model, messages });
    return response.choices[0]?.message?.content?.trim() ?? '';
  }

  private async saveConversation(params: {
    organizationId: string;
    userId: string;
    type: AiConversationType;
    title?: string;
    userContent: string;
    assistantContent: string;
    conversationId?: string;
  }) {
    let conversationId = params.conversationId;

    if (!conversationId) {
      const convo = await this.prisma.aiConversation.create({
        data: {
          organizationId: params.organizationId,
          userId: params.userId,
          type: params.type,
          title: params.title,
        },
      });
      conversationId = convo.id;
    }

    await this.prisma.aiMessage.createMany({
      data: [
        { conversationId, role: AiMessageRole.USER, content: params.userContent },
        { conversationId, role: AiMessageRole.ASSISTANT, content: params.assistantContent },
      ],
    });

    return conversationId;
  }

  // ----------------------------------------------------------------
  // EMAIL WRITER
  // ----------------------------------------------------------------
  async writeEmail(organizationId: string, userId: string, dto: EmailWriterDto) {
    let context = '';
    if (dto.customerId) {
      const customer = await this.prisma.customer.findFirst({
        where: { id: dto.customerId, organizationId },
        include: { contact: true, company: true },
      });
      if (customer) {
        context = `Customer: ${customer.name}${customer.company ? `, Company: ${customer.company.name}` : ''}${
          customer.contact ? `, Contact: ${customer.contact.firstName} ${customer.contact.lastName ?? ''}` : ''
        }`;
      }
    }

    const systemPrompt =
      'You are an expert B2B sales rep writing professional, concise, friendly sales emails. ' +
      'Write ONLY the email body (with a greeting and sign-off placeholder like "[Your name]"), no subject line, no commentary.';
    const userPrompt = context ? `${dto.prompt}\n\nContext: ${context}` : dto.prompt;

    const email = await this.complete([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    const conversationId = await this.saveConversation({
      organizationId,
      userId,
      type: AiConversationType.EMAIL_WRITER,
      title: dto.prompt.slice(0, 80),
      userContent: dto.prompt,
      assistantContent: email,
    });

    return { email, conversationId };
  }

  // ----------------------------------------------------------------
  // PROPOSAL GENERATOR
  // ----------------------------------------------------------------
  async generateProposal(organizationId: string, userId: string, dto: ProposalGeneratorDto) {
    let context = '';

    if (dto.dealId) {
      const deal = await this.prisma.deal.findFirst({
        where: { id: dto.dealId, organizationId },
        include: { customer: true, stage: true },
      });
      if (deal) {
        context += `Deal: ${deal.title}, Value: ${deal.value} ${deal.currency}, Stage: ${deal.stage.name}`;
        if (deal.customer) context += `, Customer: ${deal.customer.name}`;
      }
    }
    if (dto.notes) context += `\nAdditional notes: ${dto.notes}`;

    const systemPrompt =
      'You are a B2B sales proposal writer. Generate a professional sales proposal in Markdown with these ' +
      'sections: ## Scope, ## Pricing, ## Timeline. Be specific and concise. If exact numbers are missing, use ' +
      'reasonable placeholders like "[TBD]" rather than inventing precise figures.';

    const proposal = await this.complete([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: context || 'Generate a general proposal template.' },
    ]);

    const conversationId = await this.saveConversation({
      organizationId,
      userId,
      type: AiConversationType.PROPOSAL_GENERATOR,
      title: dto.dealId ? `Proposal for deal ${dto.dealId}` : 'Proposal',
      userContent: context || dto.notes || 'Generate proposal',
      assistantContent: proposal,
    });

    return { proposal, conversationId };
  }

  // ----------------------------------------------------------------
  // SALES COACH
  // ----------------------------------------------------------------
  async salesCoach(organizationId: string, userId: string, dto: SalesCoachDto) {
    let context = 'No specific deal context provided.';

    if (dto.dealId) {
      const deal = await this.prisma.deal.findFirst({
        where: { id: dto.dealId, organizationId },
        include: {
          stage: true,
          customer: true,
          notes: { orderBy: { createdAt: 'desc' }, take: 10 },
          activities: { orderBy: { createdAt: 'desc' }, take: 10 },
        },
      });

      if (deal) {
        context =
          `Deal: ${deal.title}\nValue: ${deal.value} ${deal.currency}\nStage: ${deal.stage.name}\n` +
          `Status: ${deal.status}\nCustomer: ${deal.customer?.name ?? 'N/A'}\n\n` +
          `Recent notes:\n${deal.notes.map((n) => `- ${n.content}`).join('\n') || 'None'}\n\n` +
          `Recent activity:\n${deal.activities.map((a) => `- [${a.type}] ${a.content ?? ''}`).join('\n') || 'None'}`;
      }
    }

    const systemPrompt =
      'You are an experienced B2B sales coach. Analyze the deal history provided and give specific, actionable ' +
      'recommendations to move the deal forward. Be direct and practical, not generic.';

    const advice = await this.complete([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `${context}\n\nQuestion: ${dto.question}` },
    ]);

    const conversationId = await this.saveConversation({
      organizationId,
      userId,
      type: AiConversationType.SALES_COACH,
      title: dto.question.slice(0, 80),
      userContent: dto.question,
      assistantContent: advice,
    });

    return { advice, conversationId };
  }

  // ----------------------------------------------------------------
  // MEETING SUMMARY
  // ----------------------------------------------------------------
  async summarizeMeeting(organizationId: string, userId: string, dto: MeetingSummaryDto) {
    const systemPrompt =
      'You summarize sales call transcripts. Return Markdown with exactly these sections: ' +
      '## Summary, ## Action Items, ## Risks, ## Next Steps. Action items should be a bullet list.';

    const summary = await this.complete([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: dto.transcript },
    ]);

    const conversationId = await this.saveConversation({
      organizationId,
      userId,
      type: AiConversationType.MEETING_SUMMARY,
      title: 'Meeting summary',
      userContent: dto.transcript.slice(0, 500),
      assistantContent: summary,
    });

    return { summary, conversationId };
  }

  // ----------------------------------------------------------------
  // CUSTOMER CHAT (chat with CRM data)
  // ----------------------------------------------------------------
  async chat(organizationId: string, userId: string, dto: AiChatDto) {
    // Lightweight context-stuffing approach: pull a bounded snapshot of the
    // org's data and let the model reason over it. For larger orgs this
    // should be replaced with real RAG over pgvector embeddings (see schema).
    const [customers, leadCounts, dealCounts] = await Promise.all([
      this.prisma.customer.findMany({
        where: { organizationId },
        take: 50,
        orderBy: { updatedAt: 'desc' },
        include: { activities: { orderBy: { createdAt: 'desc' }, take: 1 } },
      }),
      this.prisma.lead.groupBy({ by: ['stage'], where: { organizationId }, _count: true }),
      this.prisma.deal.groupBy({ by: ['status'], where: { organizationId }, _count: true }),
    ]);

    const customerSnapshot = customers.map((c) => ({
      name: c.name,
      email: c.email,
      lastActivityAt: c.activities[0]?.createdAt ?? null,
    }));

    const dataContext = JSON.stringify(
      { customers: customerSnapshot, leadsByStage: leadCounts, dealsByStatus: dealCounts },
      null,
      2,
    );

    const history: ChatMessage[] = [];
    if (dto.conversationId) {
      const priorMessages = await this.prisma.aiMessage.findMany({
        where: { conversationId: dto.conversationId },
        orderBy: { createdAt: 'asc' },
        take: 20,
      });
      for (const m of priorMessages) {
        history.push({ role: m.role.toLowerCase() as 'user' | 'assistant', content: m.content });
      }
    }

    const systemPrompt =
      'You are a CRM assistant. Answer the question using ONLY the JSON data provided below. ' +
      "If the data doesn't contain enough information to answer confidently, say so rather than guessing.\n\n" +
      `Data:\n${dataContext}`;

    const reply = await this.complete([
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: dto.message },
    ]);

    const conversationId = await this.saveConversation({
      organizationId,
      userId,
      type: AiConversationType.CUSTOMER_CHAT,
      title: dto.message.slice(0, 80),
      userContent: dto.message,
      assistantContent: reply,
      conversationId: dto.conversationId,
    });

    return { reply, conversationId };
  }

  // ----------------------------------------------------------------
  // CONVERSATION HISTORY
  // ----------------------------------------------------------------
  listConversations(organizationId: string, userId: string) {
    return this.prisma.aiConversation.findMany({
      where: { organizationId, userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getConversation(organizationId: string, userId: string, id: string) {
    const conversation = await this.prisma.aiConversation.findFirst({
      where: { id, organizationId, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }
}
