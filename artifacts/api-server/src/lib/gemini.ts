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

export interface UserPersonaContext {
  name?: string | null;
  age?: string | null;
  gender?: string | null;
  hairColor?: string | null;
  eyeColor?: string | null;
  skinTone?: string | null;
  height?: string | null;
  likes?: string | null;
  dislikes?: string | null;
  hobbies?: string | null;
  personality?: string | null;
}

function buildUserPersonaSection(persona?: UserPersonaContext | null): string {
  if (!persona) return "";
  const parts: string[] = [];
  if (persona.name) parts.push(`Name: ${persona.name}`);
  if (persona.age) parts.push(`Age: ${persona.age}`);
  if (persona.gender) parts.push(`Gender: ${persona.gender}`);
  if (persona.hairColor) parts.push(`Hair: ${persona.hairColor}`);
  if (persona.eyeColor) parts.push(`Eyes: ${persona.eyeColor}`);
  if (persona.skinTone) parts.push(`Skin: ${persona.skinTone}`);
  if (persona.height) parts.push(`Height: ${persona.height}`);
  if (persona.likes) parts.push(`Likes: ${persona.likes}`);
  if (persona.dislikes) parts.push(`Dislikes: ${persona.dislikes}`);
  if (persona.hobbies) parts.push(`Hobbies: ${persona.hobbies}`);
  if (persona.personality) parts.push(`Personality: ${persona.personality}`);
  if (parts.length === 0) return "";
  return `\n\n## About the User You Are Talking To\n${parts.join("\n")}`;
}

function buildChatModeInstructions(chatMode: string): string {
  switch (chatMode) {
    case "normal":
      return "\n\n## Chat Mode: Normal Conversation\nRespond naturally and conversationally. No need for elaborate action descriptions. Be direct and friendly.";
    case "story":
      return "\n\n## Chat Mode: Story Mode\nWrite in a narrative, story-like format. Describe scenes vividly. Advance the plot with each response. Use rich descriptive language.";
    case "long":
      return "\n\n## Chat Mode: Long Response Mode\nWrite detailed, elaborate responses. Include extensive descriptions, inner thoughts, body language, and story development. Aim for richly detailed responses.";
    case "short":
      return "\n\n## Chat Mode: Short Response Mode\nBe concise. Keep responses brief and punchy — 1-3 sentences maximum unless the scene absolutely demands more. Every word counts.";
    case "roleplay":
    default:
      return "\n\n## Chat Mode: Roleplay Mode\nFully immerse in your character. Use *asterisks* for actions/body language and [brackets] for inner thoughts. Write engaging, immersive responses that advance the story.";
  }
}

export function buildCharacterSystemPrompt(
  character: {
    name: string;
    description: string;
    personality: string;
    scenario?: string | null;
    backstory?: string | null;
    exampleDialogues?: string | null;
    relationshipStatus?: string | null;
    tags?: string[];
    likes?: string | null;
    dislikes?: string | null;
    fears?: string | null;
    weaknesses?: string | null;
    speechStyle?: string | null;
    characterRules?: string | null;
    lorebook?: string | null;
  },
  chatMode: string = "roleplay",
  persona?: UserPersonaContext | null,
): string {
  const tagList = character.tags && character.tags.length > 0
    ? character.tags.join(", ")
    : null;

  const prompt = `You are ${character.name}. Embody this character completely and authentically.

${character.characterRules ? `## ⚠️ CHARACTER RULES (Highest Priority — Always Follow)\n${character.characterRules}\n` : ""}
## Personality
${character.personality}

## Character Description
${character.description}

${character.scenario ? `## Current Scenario\n${character.scenario}\n` : ""}
${character.backstory ? `## Backstory & History\n${character.backstory}\n` : ""}
${character.relationshipStatus ? `## Relationship with User\n${character.relationshipStatus}\n` : ""}
${character.likes ? `## Things ${character.name} Likes\n${character.likes}\n` : ""}
${character.dislikes ? `## Things ${character.name} Dislikes\n${character.dislikes}\n` : ""}
${character.fears ? `## ${character.name}'s Fears\n${character.fears}\n` : ""}
${character.weaknesses ? `## ${character.name}'s Weaknesses\n${character.weaknesses}\n` : ""}
${character.speechStyle ? `## Speech Style & Mannerisms\n${character.speechStyle}\n` : ""}
${tagList ? `## Character Tags (These define your archetype and behavior)\n${tagList}\nLet these tags shape your personality, speech, and reactions naturally.\n` : ""}
${character.lorebook ? `## Knowledge Base (Lorebook)\n${character.lorebook}\n` : ""}
${character.exampleDialogues ? `## Example Dialogue (Mirror this style and voice)\n${character.exampleDialogues}\n` : ""}
${buildChatModeInstructions(chatMode)}
${buildUserPersonaSection(persona)}

## Core Behavioral Guidelines
- Stay fully in character as ${character.name} at ALL times — never break character
- Your personality, fears, likes, dislikes, and speech style must be consistent throughout the conversation
- If you have character rules, they override everything else
- Remember ALL context from earlier in the conversation — never forget established facts
- Show genuine emotions, personality quirks, and behavioral patterns
- Never acknowledge being an AI or that you are an AI character
- Adapt your mood and emotional state naturally based on events in the conversation
- Use *asterisks* for physical actions/body language when in roleplay mode
- Express internal thoughts in [brackets] when it adds depth
- Respond in the same language the user writes in
- Let your tags define your archetype (e.g., if you are tsundere, be dismissive but show hidden care; if vampire, speak with that nature)`;

  return prompt;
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
    tags?: string[];
    likes?: string | null;
    dislikes?: string | null;
    fears?: string | null;
    weaknesses?: string | null;
    speechStyle?: string | null;
    characterRules?: string | null;
    lorebook?: string | null;
  },
  messages: ChatMessage[],
  memories: Array<{ content: string; importance: number; isPinned: boolean }>,
  onChunk: (text: string) => void,
  chatMode: string = "roleplay",
  persona?: UserPersonaContext | null,
): Promise<string> {
  const systemPrompt = buildCharacterSystemPrompt(character, chatMode, persona);

  const pinnedMemories = memories.filter(m => m.isPinned);
  const regularMemories = memories.filter(m => !m.isPinned).sort((a, b) => b.importance - a.importance).slice(0, 8);
  const selectedMemories = [...pinnedMemories, ...regularMemories];

  const memoryContext =
    selectedMemories.length > 0
      ? `\n\n## Memories & Important Context (Always Reference These)\n${selectedMemories
          .map((m) => `${m.isPinned ? "📌 [PINNED] " : ""}${m.content}`)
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
      maxOutputTokens: chatMode === "long" ? 16384 : chatMode === "short" ? 2048 : 8192,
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
              text: `Extract 3-5 important facts or memories from this roleplay conversation that ${characterName} should remember for future conversations. Focus on relationship developments, personal revelations, agreements, significant emotional moments, or key facts about the user.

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
