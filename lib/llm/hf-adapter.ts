// lib/llm/hf-adapter.ts
// Custom adapter to use HuggingFace Inference API with LangChain abstractions

import {
  BaseChatModel,
  type BaseChatModelParams,
} from '@langchain/core/language_models/chat_models';
import { type BaseMessage, HumanMessage, AIMessage } from '@langchain/core/messages';
import { InferenceClient } from '@huggingface/inference';

export class ChatHuggingFaceAdapter extends BaseChatModel {
  private client: InferenceClient;
  private modelName: string;
  private temperature: number;
  private maxTokens: number;

  constructor(
    params: {
      model: string;
      apiKey: string;
      temperature?: number;
      maxTokens?: number;
    } & BaseChatModelParams,
  ) {
    super(params);
    this.client = new InferenceClient(params.apiKey);
    this.modelName = params.model;
    this.temperature = params.temperature ?? 0.7;
    this.maxTokens = params.maxTokens ?? 1000;
  }

  _llmType(): string {
    return 'huggingface_chat';
  }

  async _generate(messages: BaseMessage[]) {
    // Convert LangChain messages to HuggingFace format
    const hfMessages = messages.map((msg) => {
      if (msg instanceof HumanMessage) {
        return { role: 'user' as const, content: msg.content as string };
      }
      if (msg instanceof AIMessage) {
        return { role: 'assistant' as const, content: msg.content as string };
      }
      // Default to user message for other types
      return { role: 'user' as const, content: String(msg.content) };
    });

    try {
      const response = await this.client.chatCompletion({
        model: this.modelName,
        messages: hfMessages,
        temperature: this.temperature,
        max_tokens: this.maxTokens,
      });

      const text = response.choices?.[0]?.message?.content ?? '';

      return { generations: [{ text, message: new AIMessage(text) }] };
    } catch (error) {
      throw new Error(
        `HuggingFace API error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
