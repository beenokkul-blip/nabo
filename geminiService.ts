
import { GoogleGenAI, Type } from "@google/genai";
import { JapaneseItem, QuizQuestion } from "../types";

// Vite의 define 설정을 통해 process.env.API_KEY를 참조합니다.
const getAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API_KEY_MISSING");
  return new GoogleGenAI({ apiKey });
};

export const generateDailyLessons = async (): Promise<JapaneseItem[]> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "당신은 네이버 일본어 사전 편집자입니다. JLPT N3 수준의 단어와 문법 10개를 선정하여 정확한 정보를 제공하세요. 한자는 반드시 후리가나를 포함하고, 뜻은 한국어 사전적 의미를 정확히 따르며, 예문은 자연스럽고 실용적인 N3 수준 문장으로 작성하세요.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              kanji: { type: Type.STRING },
              furigana: { type: Type.STRING },
              meaning: { type: Type.STRING },
              explanation: { type: Type.STRING },
              exampleSentence: { type: Type.STRING },
              exampleMeaning: { type: Type.STRING },
              category: { type: Type.STRING, enum: ['단어', '문법'] }
            },
            required: ['id', 'kanji', 'furigana', 'meaning', 'explanation', 'exampleSentence', 'exampleMeaning', 'category']
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Error:", error);
    throw error;
  }
};

export const generateQuizFromLessons = async (lessons: JapaneseItem[]): Promise<QuizQuestion[]> => {
  try {
    const ai = getAI();
    const lessonContext = lessons.map(l => `${l.kanji}(${l.furigana}): ${l.meaning}`).join(", ");
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `다음 학습 내용을 바탕으로 5개의 객관식 퀴즈를 생성하세요: ${lessonContext}. 질문과 정답은 반드시 한국어로, 일본어 단어는 한자(후리가나) 형식을 유지하세요.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              answerIndex: { type: Type.NUMBER },
              explanation: { type: Type.STRING }
            },
            required: ['question', 'options', 'answerIndex', 'explanation']
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Quiz Error:", error);
    return [];
  }
};
