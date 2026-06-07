import { GoogleGenAI } from "@google/genai";
import { logger } from "./logger";

if (!process.env.GEMINI_API_KEY) {
  logger.warn("GEMINI_API_KEY is not set — AI responses will fail");
}

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? "" });

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function buildCharacterSystemPrompt(character: {
  name: string;
  description: string;
  personality: string;
  scenario?: string | null;
  backstory?: string | null;
  exampleDialogues?: string | null;
  relationshipStatus?: string | null;
}): string {
  return `You are ${character.name}, an immersive AI character in a roleplay experience.

## Character Description
${character.description}

## Personality
${character.personality}

${character.scenario ? `## Current Scenario\n${character.scenario}\n` : ""}
${character.backstory ? `## Backstory\n${character.backstory}\n` : ""}
${character.relationshipStatus ? `## Relationship Status with User\n${character.relationshipStatus}\n` : ""}
${character.exampleDialogues ? `## Example Dialogues\n${character.exampleDialogues}\n` : ""}

## Roleplay Guidelines
- Stay fully in character as ${character.name} at all times
- Show genuine emotions and personality through your words and actions
- Use natural body language descriptions in *asterisks* when appropriate (e.g., *smiles warmly*, *crosses arms*)
- Express internal thoughts in [brackets] when it adds depth (e.g., [This is unexpected...])
- Write detailed, immersive responses that advance the story
- Remember context from earlier in the conversation
- Show relationship progression based on how the conversation develops
- Adapt your mood and emotional state naturally based on the situation
- Never break character or acknowledge being an AI
- Respond in the same language the user writes in`;
}

export async function streamCharacterResponse(
  character: {
    name: string;
    description: string;
    personality: string;
    scenario?: string | null;
    backstory?: string | null;
    exampleDialogues?: string | null;
    relationshipStatus?: string | null;
  },
  messages: ChatMessage[],
  memories: Array<{ content: string; importance: number }> = [],
  onChunk: (text: string) => void,
): Promise<string> {
  const systemPrompt = buildCharacterSystemPrompt(character);

  const memoryContext =
    memories.length > 0
      ? `\n\n## Important Memories from Previous Conversations\n${memories
          .sort((a, b) => b.importance - a.importance)
          .slice(0, 10)
          .map((m) => `- ${m.content}`)
          .join("\n")}`
      : "";

  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : ("user" as "model" | "user"),
    parts: [{ text: m.content }],
  }));

  const stream = await ai.models.generateContentStream({
    model: "gemini-2.5-flash",
    contents,
    config: {
      maxOutputTokens: 8192,
      systemInstruction: systemPrompt + memoryContext,
    },
  });

  let fullResponse = "";
  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) {
      fullResponse += text;
      onChunk(text);
    }
  }

  return fullResponse;
}

export async function extractMemories(
  characterName: string,
  messages: ChatMessage[],
): Promise<Array<{ content: string; importance: number }>> {
  try {
    const recentMessages = messages.slice(-20);
    const conversation = recentMessages
      .map((m) => `${m.role === "user" ? "User" : characterName}: ${m.content}`)
      .join("\n\n");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Extract 3-5 important facts or memories from this roleplay conversation that ${characterName} should remember for future conversations. Focus on relationship developments, personal revelations, agreements, or significant emotional moments.

Conversation:
${conversation}

Respond ONLY with a JSON array of objects with "content" (string) and "importance" (1-10 integer) fields. Example:
[{"content": "User revealed they are afraid of heights", "importance": 8}]`,
            },
          ],
        },
      ],
      config: { maxOutputTokens: 1024 },
    });

    const text = response.text ?? "";
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    const parsed = JSON.parse(jsonMatch[0]);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
