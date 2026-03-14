import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getCurrentUser } from '@/lib/user'

export async function GET() {
  try {
    const session = await getCurrentUser()

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        members: {
          some: {
            id: session.userId,
          },
        },
      },
      include: {
        members: {
          select: {
            id: true,
            username: true,
            avatarUrl: true,
            status: true,
          },
        },
        messages: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    })

    return NextResponse.json(conversations)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentUser()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { participantId } = await req.json()

    // Check if conversation already exists between these two users
    const existing = await prisma.conversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { members: { some: { id: session.userId } } },
          { members: { some: { id: participantId } } },
        ],
      },
    })

    if (existing) return NextResponse.json(existing)

    const conversation = await prisma.conversation.create({
      data: {
        members: {
          connect: [{ id: session.userId }, { id: participantId }],
        },
      },
    })

    return NextResponse.json(conversation)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
