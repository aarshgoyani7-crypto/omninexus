import { GoogleGenAI, Type, GenerateContentParameters } from "@google/genai";
import { AppMode, Message, OrchestrationResult, Attachment } from "../types";

class GeminiOrchestrator {
  private ai: GoogleGenAI;

  constructor() {
    // Correctly initialize with the process.env.API_KEY directly as per guidelines
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async orchestrate(prompt: string, history: Message[], mode: AppMode, attachment?: Attachment): Promise<OrchestrationResult> {
    const personas = this.getPersonasForMode(mode);
    
    // Step 1: Parallel Draft Generation
    const draftPromises = personas.map(persona => this.getDraft(prompt, persona, history, mode, attachment));
    const drafts = await Promise.all(draftPromises);

    // Step 2: Synthesis Pass
    const synthesisParams: GenerateContentParameters = {
      model: 'gemini-3-pro-preview',
      contents: [
        { 
          role: 'user', 
          parts: [
            ...(attachment ? [{ inlineData: { data: attachment.data, mimeType: attachment.mimeType } }] : []),
            { text: this.buildSynthesisPrompt(prompt, drafts, mode) }
          ] 
        }
      ],
      config: {
        temperature: 0.2,
        thinkingConfig: { thinkingBudget: 8000 }
      }
    };

    if (mode === AppMode.RESEARCH) {
      synthesisParams.config!.tools = [{ googleSearch: {} }];
    }

    const response = await this.ai.models.generateContent(synthesisParams);
    const finalAnswer = response.text || "Orchestration failed to produce a coherent result.";

    let enrichedAnswer = finalAnswer;
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (groundingChunks && mode === AppMode.RESEARCH) {
      const links = groundingChunks
        .filter(chunk => chunk.web)
        .map(chunk => `[${chunk.web?.title}](${chunk.web?.uri})`)
        .join('\n');
      if (links) enrichedAnswer += `\n\n**Sources:**\n${links}`;
    }

    return {
      finalAnswer: enrichedAnswer,
      contributions: drafts.map((d, i) => ({
        id: crypto.randomUUID(),
        model: personas[i].name,
        content: d,
        timestamp: Date.now()
      }))
    };
  }

  private getPersonasForMode(mode: AppMode) {
    if (mode === AppMode.CODE) {
      return [
        { name: "Architect", system: "Provide a high-level system overview and pattern recommendations." },
        { name: "Senior Dev", system: "Write clean, performant, and secure implementation code." },
        { name: "QA Specialist", system: "Identify edge cases, potential bugs, and write unit test strategies." }
      ];
    }
    if (mode === AppMode.RESEARCH) {
      return [
        { name: "Fact Checker", system: "Extract key statistics, dates, and verifiable facts." },
        { name: "Analyst", system: "Identify trends, pros/cons, and conflicting viewpoints." }
      ];
    }
    return [
      { name: "Logic Core", system: "Focus on reasoning, structure, and direct utility." },
      { name: "Narrative Engine", system: "Focus on readability, tone, and engaging delivery." }
    ];
  }

  private async getDraft(prompt: string, persona: { name: string, system: string }, history: Message[], mode: AppMode, attachment?: Attachment): Promise<string> {
    try {
      const config: any = {
        systemInstruction: persona.system,
        temperature: 0.7,
      };

      if (mode === AppMode.RESEARCH) {
        config.tools = [{ googleSearch: {} }];
      }

      const contents = history.slice(-6).map(m => ({ 
        role: m.role === 'user' ? 'user' : 'model', 
        parts: [
          ...(m.attachment ? [{ inlineData: { data: m.attachment.data, mimeType: m.attachment.mimeType } }] : []),
          { text: m.content }
        ] as any
      }));

      contents.push({
        role: 'user',
        parts: [
          ...(attachment ? [{ inlineData: { data: attachment.data, mimeType: attachment.mimeType } }] : []),
          { text: prompt }
        ] as any
      });

      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents,
        config
      });
      return response.text || "";
    } catch (e) {
      return `Error in ${persona.name} stream.`;
    }
  }

  private buildSynthesisPrompt(originalPrompt: string, drafts: string[], mode: AppMode): string {
    return `
      USER REQUEST: "${originalPrompt}"
      CONTEXT MODE: ${mode}
      I have obtained multiple perspectives from specialized sub-models:
      ${drafts.map((d, i) => `STREAM ${i+1}:\n${d}\n`).join('\n')}
      INSTRUCTION: Consolidate the above into a single, master response.
    `;
  }
}

export const geminiOrchestrator = new GeminiOrchestrator();
