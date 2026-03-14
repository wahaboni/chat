'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, Phone, Video, MoreVertical, Plus, Smile, User, CheckCheck } from 'lucide-react'
import { useSocket } from '@/context/SocketContext'
import { ConversationType, UserType, MessageType } from '@/types/chat'

interface ChatWindowProps {
  conversation: ConversationType
  currentUser: UserType
  onVoiceCall: () => void
  onVideoCall: () => void
}

export default function ChatWindow({ conversation, currentUser, onVoiceCall, onVideoCall }: ChatWindowProps) {
  const [messages, setMessages] = useState<MessageType[]>(conversation.messages || [])
  const [newMessage, setNewMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [otherUserTyping, setOtherUserTyping] = useState(false)
  const { socket } = useSocket()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    setMessages(conversation.messages || [])
  }, [conversation.id, conversation.messages])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (!socket || !conversation) return

    socket.emit('join-room', conversation.id)

    const handleMessage = (data: MessageType) => {
      setMessages((prev) => [...prev, data])
    }

    const handleTyping = ({ username }: { username: string }) => {
      if (username !== currentUser.username) {
        setOtherUserTyping(true)
      }
    }

    const handleStopTyping = () => {
      setOtherUserTyping(false)
    }

    socket.on('receive-message', handleMessage)
    socket.on('user-typing', handleTyping)
    socket.on('user-stop-typing', handleStopTyping)

    return () => {
      socket.off('receive-message', handleMessage)
      socket.off('user-typing', handleTyping)
      socket.off('user-stop-typing', handleStopTyping)
    }
  }, [socket, conversation, currentUser.username])

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || !socket) return

    const messageData = {
      content: newMessage,
      senderId: currentUser.id,
      sender: { username: currentUser.username },
      conversationId: conversation.id,
    }

    socket.emit('send-message', messageData)
    setNewMessage('')
    socket.emit('stop-typing', { conversationId: conversation.id })
    setIsTyping(false)
  }

  const handleTypingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value)

    if (!isTyping && socket) {
      setIsTyping(true)
      socket.emit('typing', { conversationId: conversation.id, username: currentUser.username })
    }

    if (e.target.value === '') {
      setIsTyping(false)
      socket.emit('stop-typing', { conversationId: conversation.id })
    }
  }

  const otherUser = conversation.members.find((m: UserType) => m.id !== currentUser.id)

  return (
    <div className="flex-1 flex flex-col bg-slate-950 h-full relative overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center text-slate-300 ring-2 ring-slate-800/50">
            {otherUser?.avatarUrl ? (
              <img src={otherUser.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
            ) : (
              <User size={20} />
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-white leading-none mb-1">{otherUser?.username || 'Chat'}</h2>
            <p className="text-[10px] text-slate-400 flex items-center gap-1.5 font-medium">
              {otherUserTyping ? (
                <span className="text-blue-400 italic">typing...</span>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                  Active now
                </>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={onVoiceCall}
            className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
          >
            <Phone size={20} />
          </button>
          <button 
            onClick={onVideoCall}
            className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
          >
            <Video size={20} />
          </button>
          <button className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all">
            <MoreVertical size={20} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {messages.map((msg, idx) => {
          const isMe = msg.senderId === currentUser.id
          return (
            <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] md:max-w-[70%] group relative ${isMe ? 'items-end' : 'items-start'}`}>
                <div 
                  className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-lg ${
                    isMe 
                      ? 'bg-blue-600 text-white rounded-tr-none' 
                      : 'bg-slate-800 text-slate-200 rounded-tl-none'
                  }`}
                >
                  {msg.content}
                  <div className={`flex items-center gap-1 mt-1 justify-end ${isMe ? 'text-blue-200' : 'text-slate-500'}`}>
                    <span className="text-[10px] font-medium">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {isMe && <CheckCheck size={12} />}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-slate-900/50 backdrop-blur-xl border-t border-slate-800">
        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
          <button type="button" className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all flex-shrink-0">
            <Plus size={22} />
          </button>
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Type a message..."
              className="w-full bg-slate-800/50 border border-slate-700 text-white pl-4 pr-12 py-3 rounded-2xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all text-sm placeholder:text-slate-500"
              value={newMessage}
              onChange={handleTypingChange}
            />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-400 transition-colors">
              <Smile size={20} />
            </button>
          </div>
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="p-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:opacity-50 text-white rounded-2xl shadow-lg shadow-blue-500/20 transition-all flex-shrink-0"
          >
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  )
}
