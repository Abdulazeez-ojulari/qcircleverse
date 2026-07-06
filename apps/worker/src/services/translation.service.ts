import axios from 'axios';

type TranslateInput = {
  text: string;
  targetLanguage: string;
};

export class TranslationService {
  /**
   * Translate text using external provider (OpenAI / DeepL / Google)
   * You can swap provider later without changing worker logic.
   */
  async translate({ text, targetLanguage }: TranslateInput): Promise<string> {
    if (!text?.trim()) return '';

    // ✅ TEMP IMPLEMENTATION (safe fallback)
    // Replace with DeepL / OpenAI later

    if (targetLanguage === 'en') return text;

    try {
      const response = await axios.post(
        'https://libretranslate.de/translate',
        {
          q: text,
          source: 'auto',
          target: targetLanguage,
          format: 'text',
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 8000,
        },
      );

      return response.data.translatedText;
    } catch (error) {
      console.error('Translation failed:', error);

      // ⚠️ NEVER break pipeline if translation fails
      return text;
    }
  }
}