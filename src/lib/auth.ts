import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import * as jose from 'jose'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'
const JWT_SECRET_Uint8 = new TextEncoder().encode(JWT_SECRET)

export const hashPassword = async (password: string) => {
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(password, salt)
}

export const comparePassword = async (password: string, hash: string) => {
  return bcrypt.compare(password, hash)
}

export const signToken = (payload: object) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
}

export const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch {
    return null
  }
}

export const verifyTokenEdge = async (token: string) => {
  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET_Uint8)
    return payload
  } catch {
    return null
  }
}
