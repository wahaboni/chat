import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/user'
import prisma from '@/lib/prisma'
import ChatLayout from '@/components/Chat/ChatLayout'

export default async function HomePage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch full user data including avatar from DB
  const fullUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { id: true, username: true, avatarUrl: true, status: true }
  })

  if (!fullUser) {
    redirect('/login')
  }

  // Fetch initial conversations
  const conversations = await prisma.conversation.findMany({
    where: {
      members: {
        some: {
          id: user.userId,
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
        take: 20, // Initial batch
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
  })

  return <ChatLayout initialConversations={conversations} currentUser={fullUser} />
}
