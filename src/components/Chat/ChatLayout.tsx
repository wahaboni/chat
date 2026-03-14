'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import Sidebar from '@/components/Chat/Sidebar'
import ChatWindow from '@/components/Chat/ChatWindow'
import CallOverlay from '@/components/Chat/CallOverlay'
import { MessageSquare } from 'lucide-react'
import { useSocket } from '@/context/SocketContext'
import { webrtcConfig } from '@/webrtc/config'

import { ConversationType, UserType } from '@/types/chat'

interface ChatLayoutProps {
  initialConversations: ConversationType[]
  currentUser: UserType
}

export default function ChatLayout({ initialConversations, currentUser }: ChatLayoutProps) {
  const [conversations] = useState<ConversationType[]>(initialConversations)
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(true)
  
  // Call state
  const [call, setCall] = useState<{
    isActive: boolean
    type: 'voice' | 'video'
    status: 'ringing' | 'active' | 'incoming'
    otherUser: { id: string, username: string, avatarUrl?: string | null }
  } | null>(null)
  
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  
  const { socket } = useSocket()
  const peerRef = useRef<RTCPeerConnection | null>(null)
  const incomingSignalRef = useRef<RTCSessionDescriptionInit | null>(null)

  const activeConversation = useMemo(() => {
    return activeConversationId ? conversations.find(c => c.id === activeConversationId) || null : null
  }, [activeConversationId, conversations])
  const stopTracks = (stream: MediaStream | null) => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
    }
  }

  const handleEndCall = useCallback(() => {
    if (call?.otherUser?.id && socket) {
      socket.emit('end-call', { to: call.otherUser.id })
    }
    setCall(null)
    
    stopTracks(localStream)
    stopTracks(remoteStream)
    setLocalStream(null)
    setRemoteStream(null)

    if (peerRef.current) {
      peerRef.current.close()
      peerRef.current = null
    }
  }, [call, socket, localStream, remoteStream])

  const createPeer = useCallback((otherUserId: string) => {
    const pc = new RTCPeerConnection(webrtcConfig)
    
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('ice-candidate', {
          to: otherUserId,
          candidate: event.candidate
        })
      }
    }

    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0])
    }

    peerRef.current = pc
    return pc
  }, [socket])

  useEffect(() => {
    // Handling mobile view side effects
  }, [activeConversationId])

  useEffect(() => {
    if (socket && currentUser.id) {
      socket.emit('join-room', currentUser.id)
      console.log(`Joining user room: ${currentUser.id}`)
    }
  }, [socket, currentUser.id])

  useEffect(() => {
    if (!socket) return

    socket.on('incoming-call', async ({ from, name, type, signal }: { from: string, name: string, type: 'voice' | 'video', signal: RTCSessionDescriptionInit }) => {
      setCall({
        isActive: true,
        type,
        status: 'incoming',
        otherUser: { id: from, username: name }
      })
      incomingSignalRef.current = signal
    })

    socket.on('call-accepted', async (signal: RTCSessionDescriptionInit) => {
      setCall(prev => prev ? { ...prev, status: 'active' } : null)
      if (peerRef.current && signal) {
        await peerRef.current.setRemoteDescription(new RTCSessionDescription(signal))
      }
    })

    socket.on('ice-candidate', async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
      if (peerRef.current && candidate) {
        try {
          await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate))
        } catch (e) {
          console.error("Error adding ice candidate", e)
        }
      }
    })

    socket.on('call-ended', () => {
      handleEndCall()
    })

    return () => {
      socket.off('incoming-call')
      socket.off('call-accepted')
      socket.off('ice-candidate')
      socket.off('call-ended')
    }
  }, [socket, handleEndCall])

  const handleSelectConversation = (id: string) => {
    setActiveConversationId(id)
    setIsMobileMenuOpen(false)
  }

  const handleStartCall = async (type: 'voice' | 'video') => {
    if (!activeConversation || !socket) return
    const otherUser = activeConversation.members.find(m => m.id !== currentUser.id)
    if (!otherUser) return
    
    setCall({
      isActive: true,
      type,
      status: 'ringing',
      otherUser
    })

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Camera/Microphone access is not available. Note: browsers require HTTPS for camera access on non-localhost addresses.")
      handleEndCall()
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: type === 'video',
        audio: true
      })
      setLocalStream(stream)

      const pc = createPeer(otherUser.id)
      stream.getTracks().forEach(track => pc.addTrack(track, stream))

      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      socket.emit('call-user', {
        userToCall: otherUser.id,
        signalData: offer,
        from: currentUser.id,
        name: currentUser.username,
        type
      })
    } catch (err) {
      console.error("Error starting call", err)
      handleEndCall()
    }
  }

  const handleAcceptCall = async () => {
    if (!call || !socket) return
    setCall({ ...call, status: 'active' })
    
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Camera/Microphone access is not available. Chrome/Safari require HTTPS for camera access on mobile.")
      handleEndCall()
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: call.type === 'video',
        audio: true
      })
      setLocalStream(stream)

      const pc = createPeer(call.otherUser.id)
      stream.getTracks().forEach(track => pc.addTrack(track, stream))

      const incomingSignal = incomingSignalRef.current
      if (incomingSignal) {
        await pc.setRemoteDescription(new RTCSessionDescription(incomingSignal))
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        
        socket.emit('answer-call', { to: call.otherUser.id, signal: answer })
      }
    } catch (err) {
      console.error("Error accepting call", err)
      handleEndCall()
    }
  }

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden relative">
      {/* Call Overlay */}
      {call?.isActive && (
        <CallOverlay 
          type={call.type}
          status={call.status}
          otherUser={call.otherUser}
          localStream={localStream}
          remoteStream={remoteStream}
          onAccept={handleAcceptCall}
          onReject={handleEndCall}
          onEnd={handleEndCall}
        />
      )}

      {/* Sidebar - Hidden on mobile if a chat is active */}
      <div className={`${isMobileMenuOpen ? 'flex' : 'hidden md:flex'} w-full md:w-80 h-full flex-shrink-0 z-20`}>
        <Sidebar 
          conversations={conversations} 
          activeId={activeConversationId || undefined} 
          onSelect={handleSelectConversation}
          currentUser={currentUser}
        />
      </div>

      {/* Main Chat Area */}
      <div className={`${!isMobileMenuOpen ? 'flex' : 'hidden md:flex'} flex-1 h-full flex-col relative`}>
        {activeConversation ? (
          <>
            {/* Back button for mobile */}
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden absolute top-4 left-4 z-20 p-2 bg-slate-800 rounded-full text-white shadow-lg"
            >
              <MessageSquare size={18} />
            </button>
            <ChatWindow 
              conversation={activeConversation} 
              currentUser={currentUser}
              onVoiceCall={() => handleStartCall('voice')}
              onVideoCall={() => handleStartCall('video')}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 p-8 text-center">
            <div className="w-24 h-24 bg-slate-900 rounded-3xl flex items-center justify-center mb-6 shadow-2xl border border-slate-800 animate-pulse">
              <MessageSquare size={48} className="text-blue-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Welcome to ChatPWA</h2>
            <p className="text-slate-400 max-w-md text-sm leading-relaxed">
              Select a conversation from the sidebar to start messaging. Your messages are synchronized across all your devices.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
