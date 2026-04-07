import { generateFlashcards } from '@/lib/hf'

// Mock fetch
global.fetch = jest.fn().mockResolvedValue({
  ok: true,
  json: async () => [{ generated_text: 'Q: What is AI?\nA: Artificial Intelligence.\n---\nQ: What is ML?\nA: Machine Learning.' }],
}) as jest.Mock

describe('generateFlashcards', () => {
  it('parses Q/A pairs correctly', async () => {
    const cards = await generateFlashcards('Some text about AI and ML', 2)
    expect(cards).toHaveLength(2)
    expect(cards[0].front).toBe('What is AI?')
    expect(cards[0].back).toBe('Artificial Intelligence.')
    expect(cards[1].front).toBe('What is ML?')
    expect(cards[1].back).toBe('Machine Learning.')
  })
})
