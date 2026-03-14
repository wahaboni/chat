'use client'

import { useState } from 'react'
import { Search, Plus, LogOut, User } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { ConversationType, UserType } from '@/types/chat'

interface SidebarProps {
  conversations: ConversationType[]
  activeId?: string
  onSelect: (id: string) => void
  currentUser: UserType
}

export default function Sidebar({ conversations, activeId, onSelect, currentUser }: SidebarProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [showNewChat, setShowNewChat] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [searchResults, setSearchResults] = useState<UserType[]>([])
  const [searching, setSearching] = useState(false)
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login')
    } catch (err) {
      console.error('Logout failed:', err)
      // Fallback: clear client side if possible, but it won't work for httpOnly
      document.cookie = 'token=; Max-Age=0; path=/;'
      router.push('/login')
    }
  }

  const searchUsers = async (q: string) => {
    setUserSearch(q)
    if (q.length < 2) {
      setSearchResults([])
      return
    }

    setSearching(true)
    try {
      const res = await fetch(`/api/users?q=${q}`)
      const data = await res.json()
      if (res.ok) {
        setSearchResults(data)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSearching(false)
    }
  }

  const startConversation = async (userId: string) => {
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participantId: userId }),
      })
      const data = await res.json()
      if (res.ok) {
        onSelect(data.id)
        setShowNewChat(false)
        setUserSearch('')
        setSearchResults([])
        router.refresh()
      }
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="w-full md:w-80 h-full border-r border-slate-800 flex flex-col bg-slate-900 shadow-xl overflow-hidden relative">
      {/* New Chat Modal */}
      {showNewChat && (
        <div className="absolute inset-0 z-50 bg-slate-900 flex flex-col animate-in slide-in-from-left duration-200">
          <div className="p-4 flex items-center gap-4 border-b border-slate-800 bg-slate-900/50">
            <button 
              onClick={() => setShowNewChat(false)}
              className="p-1 text-slate-400 hover:text-white transition-colors"
            >
              <Plus size={24} className="rotate-45" />
            </button>
            <h2 className="text-lg font-semibold text-white">New Chat</h2>
          </div>
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
              <input
                type="text"
                placeholder="Search username..."
                className="w-full bg-slate-950/50 border border-slate-700/50 text-white pl-9 pr-4 py-2.5 rounded-xl focus:ring-1 focus:ring-blue-500 text-sm outline-none transition-all"
                value={userSearch}
                onChange={(e) => searchUsers(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {searching ? (
              <div className="p-4 text-center text-slate-500 text-sm">Searching...</div>
            ) : searchResults.length > 0 ? (
              searchResults.map(user => (
                <button
                  key={user.id}
                  onClick={() => startConversation(user.id)}
                  className="w-full p-4 flex items-center gap-4 hover:bg-slate-800 transition-colors border-b border-slate-800/20"
                >
                  <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center text-slate-300">
                    {user.avatarUrl ? <img src={user.avatarUrl} className="w-full h-full rounded-full" /> : <User size={20} />}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-white">{user.username}</p>
                    <p className="text-xs text-slate-500">{user.status}</p>
                  </div>
                </button>
              ))
            ) : userSearch.length >= 2 ? (
              <div className="p-8 text-center text-slate-500 text-sm">No users found</div>
            ) : (
              <div className="p-8 text-center text-slate-500 text-sm">Type to search for users</div>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white ring-2 ring-blue-500/20">
            {currentUser?.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
            ) : (
              <User size={20} />
            )}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-white truncate max-w-[100px]">{currentUser?.username}</p>
            <p className="text-[10px] text-green-400">Online</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setShowNewChat(true)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <Plus size={20} />
          </button>
          <button 
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-slate-800/50">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
          <input
            type="text"
            placeholder="Search messages..."
            className="w-full bg-slate-950/50 border border-slate-700/50 text-white pl-9 pr-4 py-2.5 rounded-xl focus:ring-1 focus:ring-blue-500 text-sm outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {conversations.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center">
            <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mb-3">
              <Plus className="text-slate-500" size={24} />
            </div>
            <p className="text-slate-400 text-sm font-medium">No conversations yet</p>
            <p className="text-slate-500 text-xs mt-1">Start a new chat to begin messaging</p>
          </div>
        ) : (
          conversations
            .filter(c => c.name?.toLowerCase().includes(searchTerm.toLowerCase()) || c.members.some((m: any) => m.username.toLowerCase().includes(searchTerm.toLowerCase())))
            .map((conv) => (
              <button
                key={conv.id}
                onClick={() => onSelect(conv.id)}
                className={`w-full p-4 flex items-center gap-4 transition-all border-b border-slate-800/20 hover:bg-slate-800/50 ${
                  activeId === conv.id ? 'bg-blue-600/10 border-r-2 border-r-blue-500' : ''
                }`}
              >
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 bg-slate-700 rounded-full flex items-center justify-center text-slate-300">
                    <User size={24} />
                  </div>
                  {conv.members.some((m: any) => m.status === 'online' && m.id !== currentUser.id) && (
                    <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-slate-900 rounded-full"></div>
                  )}
                </div>
                <div className="flex-1 text-left overflow-hidden">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {conv.isGroup ? conv.name : conv.members.find((m: any) => m.id !== currentUser.id)?.username || 'Chat'}
                    </h3>
                    <span className="text-[10px] text-slate-500 font-medium">10:45 AM</span>
                  </div>
                  <p className="text-xs text-slate-400 truncate leading-relaxed">
                    {conv.messages?.[0]?.content || 'Start a conversation...'}
                  </p>
                </div>
                {(conv.unreadCount ?? 0) > 0 && (
                  <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-[10px] text-white font-bold ml-1">
                    {conv.unreadCount}
                  </div>
                )}
              </button>
            ))
        )}
      </div>
    </div>
  )
}
