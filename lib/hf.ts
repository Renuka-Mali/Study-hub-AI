// lib/hf.ts — Hugging Face Inference API helpers (free models)
// Models: facebook/bart-large-cnn (summarization), google/flan-t5-large (flashcards)

const HF_API_BASE = 'https://api-inference.huggingface.co/models'

interface HFSummarizeInput {
  text: string
  maxLength?: number
  minLength?: number
}

interface HFSummarizeOutput {
  summary_text: string
}

export async function summarizeText(input: HFSummarizeInput): Promise<string> {
  const model = process.env.HF_SUMMARIZATION_MODEL ?? 'facebook/bart-large-cnn'

  // Retry up to 3 times (model may be loading on free tier)
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(`${HF_API_BASE}/${model}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.HF_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: input.text.slice(0, 4000), // BART max input
        parameters: {
          max_length: input.maxLength ?? 300,
          min_length: input.minLength ?? 80,
          do_sample: false,
        },
      }),
    })

    if (response.status === 503) {
      // Model loading — wait and retry
      const body = await response.json()
      const waitTime = body.estimated_time ?? 20
      await new Promise(r => setTimeout(r, Math.min(waitTime * 1000, 30000)))
      continue
    }

    if (!response.ok) {
      const err = await response.text()
      throw new Error(`HF summarize failed: ${err}`)
    }

    const data: HFSummarizeOutput[] = await response.json()
    return data[0].summary_text
  }

  throw new Error('HF summarization model timed out. Please try again.')
}

export interface Flashcard {
  front: string
  back: string
}

export async function generateFlashcards(text: string, count = 5): Promise<Flashcard[]> {
  const model = process.env.HF_FLASHCARD_MODEL ?? 'google/flan-t5-large'
  const prompt = `Generate ${count} question-answer flashcard pairs from the following text.
Format each pair as "Q: <question>\\nA: <answer>" and separate pairs with "---".

Text:
${text.slice(0, 2000)}

Flashcards:`

  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(`${HF_API_BASE}/${model}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.HF_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: 600,
          temperature: 0.7,
          do_sample: true,
        },
      }),
    })

    if (response.status === 503) {
      const body = await response.json()
      const waitTime = body.estimated_time ?? 20
      await new Promise(r => setTimeout(r, Math.min(waitTime * 1000, 30000)))
      continue
    }

    if (!response.ok) {
      const err = await response.text()
      throw new Error(`HF flashcard failed: ${err}`)
    }

    const data: Array<{ generated_text: string }> = await response.json()
    const raw = data[0].generated_text

    // Parse "Q: ...\nA: ..." pairs separated by "---"
    const pairs = raw.split('---').map(p => p.trim()).filter(Boolean)
    const cards = pairs.map((pair, i): Flashcard => {
      const qMatch = pair.match(/Q:\s*(.+)/i)
      const aMatch = pair.match(/A:\s*([\s\S]+)/i)
      return {
        front: qMatch?.[1]?.trim() ?? `Question ${i + 1}`,
        back: aMatch?.[1]?.trim() ?? 'Answer not found',
      }
    }).slice(0, count)

    // If we got at least 1 card, return. Otherwise generate placeholders.
    if (cards.length > 0) return cards

    // Fallback: split by line and try to make pairs
    const lines = raw.split('\n').filter(Boolean)
    if (lines.length >= 2) {
      return lines.slice(0, count * 2).reduce<Flashcard[]>((acc, line, i) => {
        if (i % 2 === 0) acc.push({ front: line.replace(/^Q:\s*/i, ''), back: '' })
        else acc[acc.length - 1].back = line.replace(/^A:\s*/i, '')
        return acc
      }, []).filter(c => c.front && c.back).slice(0, count)
    }

    return [{ front: 'Generated content', back: raw.slice(0, 200) }]
  }

  throw new Error('HF flashcard model timed out. Please try again.')
}
