import { Worker } from 'bullmq';
import { redis } from '../../../../packages/queues/src/redis';
import axios from 'axios';
import { DeepgramStream } from '../stt/deepgram.service';
import { TranslationService } from '../services/translation.service';

const translationService = new TranslationService();

// key = meetingId:participantId
const streams = new Map<string, DeepgramStream>();

new Worker(
  'caption-jobs',
  async (job) => {
    const {
      meetingId,
      participantId,
      audio,
      targetLanguages = ['en'],
    } = job.data;

    const key = `${meetingId}:${participantId}`;

    let stream = streams.get(key);

    if (!stream) {
      stream = new DeepgramStream();

      await stream.connect(async (transcript) => {
        // For each transcript → translate → send to API
        for (const lang of targetLanguages) {
          const translatedText =
            await translationService.translate({
              text: transcript.text,
              targetLanguage: lang,
            });

          await axios.post(
            `${process.env.API_URL}/meetings/${meetingId}/captions/internal/upsert`,
            {
              meetingId,
              participantId,
              text: transcript.text,
              translatedText,
              startedAtMs: transcript.startedAtMs,
              endedAtMs: transcript.endedAtMs,
              isFinal: transcript.isFinal,
              targetLanguage: lang,
            },
            {
              headers: {
                'x-internal-secret': process.env.INTERNAL_SECRET!,
              },
            },
          );
        }
      });

      streams.set(key, stream);
    }

    /**
     * Send raw audio to Deepgram
     * MUST be PCM 16-bit linear audio
     */
    stream.sendAudio(Buffer.from(audio));
  },
  {
    connection: redis,
  },
);