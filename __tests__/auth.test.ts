import { signToken, verifyToken } from '@/lib/auth'

process.env.NEXTAUTH_SECRET = 'test-secret-at-least-32-characters-long'

describe('Auth tokens', () => {
  it('signs and verifies a token round-trip', () => {
    const userId = 'test-user-id'
    const token = signToken(userId)
    expect(verifyToken(token)).toBe(userId)
  })

  it('rejects tampered tokens', () => {
    const token = signToken('test-user-id')
    const tampered = token.slice(0, -3) + 'xxx'
    expect(verifyToken(tampered)).toBeNull()
  })
})
