export interface UserType {
  id: string
  username: string
  avatarUrl?: string | null
  status: string
}

export interface MessageType {
  id: string
  content: string
  senderId: string
  sender: { username: string }
  createdAt: string
}

export interface ConversationType {
  id: string
  isGroup: boolean
  name?: string | null
  members: UserType[]
  messages: MessageType[]
  unreadCount?: number
}
