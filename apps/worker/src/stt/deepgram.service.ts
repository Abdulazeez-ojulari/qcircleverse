import { DeepgramClient } from '@deepgram/sdk';

type TranscriptCallback = (data: {
  text: string;
  isFinal: boolean;
  startedAtMs: number;
  endedAtMs: number;
}) => void;

export class DeepgramStream {
  private deepgram;
  private connection: any;
  private isReady = false;

  constructor() {
    this.deepgram = new DeepgramClient({ apiKey: process.env.DEEPGRAM_API_KEY });
  }

  /**
   * Create a streaming connection per participant
   */
  async connect(onTranscript: TranscriptCallback) {
    this.connection = await this.deepgram.listen.v1.connect({
      model: 'nova-3',
      language: 'en',
      punctuate: "true",
      interim_results: "true",
      smart_format: "true",
      encoding: 'linear16',
      sample_rate: 16000,
      Authorization: ""
    });

    this.connection.on("open", () => {
      this.isReady = true;
      console.log('Deepgram connected');
    });

    this.connection.on("message", (data: any) => {
      const alt = data.channel?.alternatives?.[0];
      const text = alt?.transcript;

      if (!text) return;

      onTranscript({
        text,
        isFinal: data.is_final,
        startedAtMs: Date.now() - 1000,
        endedAtMs: Date.now(),
      });
    });

    this.connection.on("error", (err: any) => {
      console.error('Deepgram error:', err);
    });

    this.connection.on("close", () => {
      console.log('Deepgram connection closed');
      this.isReady = false;
    });

    return this;
  }

  /**
   * Send audio chunk (PCM 16-bit)
   */
  sendAudio(chunk: Buffer | Int16Array) {
    if (!this.isReady || !this.connection) return;

    this.connection.send(chunk);
  }

  /**
   * Gracefully close stream
   */
  close() {
    try {
      this.connection?.finish();
    } catch (e) {
      console.error('Error closing Deepgram stream:', e);
    }
  }
}