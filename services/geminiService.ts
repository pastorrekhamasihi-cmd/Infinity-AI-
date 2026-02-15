import { GoogleGenAI, Content, Part } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";
import { Message, Role, OperationalMode, Attachment } from "../types";

const getClient = () => {
  // Safety check for process.env to prevent ReferenceError in some browser environments
  let apiKey = '';
  try {
    if (typeof process !== 'undefined' && process.env) {
      apiKey = process.env.API_KEY || '';
    }
  } catch (e) {
    console.error("Error accessing process.env", e);
  }

  if (!apiKey) {
    // Fallback or helpful error if key is missing (prevents crash)
    console.error("API Key is missing");
    throw new Error("API Key not found. Please check your configuration.");
  }
  return new GoogleGenAI({ apiKey });
};

const getErrorMessage = (error: any): string => {
  const msg = error.message || error.toString();
  
  if (msg.includes("401") || msg.includes("API key not valid")) {
    return "Invalid API Key. Please check your settings.";
  }
  if (msg.includes("429") || msg.includes("Quota exceeded")) {
    return "Usage limit exceeded. Please try again later.";
  }
  if (msg.includes("503") || msg.includes("overloaded")) {
    return "The model is currently overloaded. Please try again in a moment.";
  }
  if (msg.includes("SAFETY")) {
    return "I cannot generate a response for this prompt due to safety guidelines.";
  }
  if (msg.includes("candidate") && msg.includes("finishReason")) {
     return "The model stopped generating unexpectedly (likely safety or length limit).";
  }
  
  return "Connection error. Please check your internet or try again.";
};

export const sendMessageToGemini = async (
  history: Message[],
  currentMessage: string,
  attachments: Attachment[],
  mode: OperationalMode,
  onStream: (chunk: string) => void
): Promise<string> => {
  const ai = getClient();

  // Prepare current message parts
  const currentParts: Part[] = [];
  
  if (attachments.length > 0) {
    attachments.forEach(att => {
      if (att.mimeType && att.data) {
        currentParts.push({
          inlineData: {
            mimeType: att.mimeType,
            data: att.data
          }
        });
      }
    });
  }
  
  if (currentMessage.trim()) {
    currentParts.push({ text: currentMessage });
  }

  // Fallback if no content
  if (currentParts.length === 0) {
    currentParts.push({ text: " " });
  }

  try {
    // HANDLE IMAGE GENERATION MODE
    if (mode === OperationalMode.IMAGE_GEN) {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: currentParts
        },
      });
      
      let finalContent = "";
      
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.text) {
            finalContent += part.text + "\n\n";
          }
          if (part.inlineData) {
            // Ensure distinct paragraph for the image so MarkdownRenderer and regex pick it up correctly
            finalContent += `\n\n![Generated Image](data:${part.inlineData.mimeType};base64,${part.inlineData.data})\n\n`;
          }
        }
      } else {
        finalContent = "No image was generated. Please try a different prompt.";
      }
      
      onStream(finalContent);
      return finalContent;
    }

    // HANDLE TEXT/CHAT MODES
    
    // 1. Filter out invalid messages
    const cleanHistory = history.filter(msg => !msg.isError && msg.id !== 'welcome');

    // 2. Sanitize History: Ensure STRICT alternating roles (User -> Model -> User)
    // Gemini API throws error if we send User -> User or Model -> Model
    const chatHistory: Content[] = [];
    let lastRole: string | null = null;

    for (const msg of cleanHistory) {
        const apiRole = msg.role === Role.USER ? 'user' : 'model';
        
        // Skip if role is same as last role (deduplicate consecutive roles)
        if (apiRole === lastRole) continue;

        const parts: Part[] = [];
        if (msg.attachments && msg.attachments.length > 0) {
            msg.attachments.forEach(att => {
                parts.push({
                    inlineData: {
                        mimeType: att.mimeType,
                        data: att.data
                    }
                });
            });
        }
        parts.push({ text: msg.text || " " });

        chatHistory.push({
            role: apiRole,
            parts: parts
        });
        
        lastRole = apiRole;
    }
    
    // Ensure history doesn't end with 'user' because we are about to send a new 'user' message.
    if (chatHistory.length > 0 && chatHistory[chatHistory.length - 1].role === 'user') {
        chatHistory.pop();
    }

    // Determine Model and Config based on Mode
    let modelName = "gemini-3-flash-preview"; 
    let tools: any[] | undefined = undefined;

    switch (mode) {
      case OperationalMode.THINKING:
        modelName = "gemini-3-pro-preview";
        break;
      case OperationalMode.DEEP_RESEARCH:
      case OperationalMode.CREATIVE:
        modelName = "gemini-3-pro-preview";
        break;
      case OperationalMode.WEB_SEARCH:
        modelName = "gemini-3-pro-preview"; 
        tools = [{ googleSearch: {} }];
        break;
      case OperationalMode.STUDY_LEARN:
      case OperationalMode.DEFAULT:
      default:
        modelName = "gemini-3-flash-preview";
        break;
    }

    const chat = ai.chats.create({
      model: modelName,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION + `\n\nCURRENT OPERATIONAL MODE: ${mode}`,
        tools: tools,
      },
      history: chatHistory
    });

    const result = await chat.sendMessageStream({
      message: currentParts
    });

    let fullText = "";
    const groundingSources: Set<string> = new Set();

    for await (const chunk of result) {
      const chunkText = chunk.text;
      if (chunkText) {
        fullText += chunkText;
        onStream(chunkText);
      }

      const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (groundingChunks) {
        groundingChunks.forEach((gChunk: any) => {
          if (gChunk.web?.uri) {
            groundingSources.add(`[${gChunk.web.title || 'Source'}](${gChunk.web.uri})`);
          }
        });
      }
    }

    if (groundingSources.size > 0) {
      const sourcesList = Array.from(groundingSources);
      const sourcesText = "\n\n**Sources:**\n" + sourcesList.map(s => `- ${s}`).join("\n");
      fullText += sourcesText;
      onStream(sourcesText);
    }

    return fullText;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error(getErrorMessage(error));
  }
};