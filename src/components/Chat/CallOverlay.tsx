import { useState, useRef, useEffect } from 'react'
import { Phone, Mic, MicOff, Video, VideoOff, PhoneOff } from 'lucide-react'

interface CallOverlayProps {
  type: 'voice' | 'video'
  status: 'ringing' | 'active' | 'incoming'
  otherUser: { id: string, username: string, avatarUrl?: string | null }
  localStream: MediaStream | null
  remoteStream: MediaStream | null
  onAccept: () => void
  onReject: () => void
  onEnd: () => void
}

export default function CallOverlay({ 
  type, 
  status, 
  otherUser, 
  localStream, 
  remoteStream, 
  onAccept, 
  onReject, 
  onEnd 
}: CallOverlayProps) {
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const remoteVideoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream
    }
  }, [remoteStream])

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = isMuted
      })
      setIsMuted(!isMuted)
    }
  }

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = isVideoOff
      })
      setIsVideoOff(!isVideoOff)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-2xl">
      <div className="w-full max-w-lg p-8 flex flex-col items-center">
        {type === 'video' && status === 'active' ? (
          <div className="w-full aspect-video bg-slate-900 rounded-3xl overflow-hidden relative shadow-2xl mb-8 border border-slate-800">
            {/* Remote Stream */}
            <video 
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            {!remoteStream && (
               <div className="absolute inset-0 flex items-center justify-center bg-slate-800">
                <Video size={64} className="text-slate-600 animate-pulse" />
              </div>
            )}
            
            {/* Local Stream */}
            <div className="absolute bottom-4 right-4 w-32 h-44 bg-slate-950 rounded-2xl border-2 border-slate-800 shadow-xl overflow-hidden z-10">
              <video 
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover mirror"
              />
              {isVideoOff && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                  <VideoOff size={24} className="text-slate-700" />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mb-12 flex flex-col items-center">
            <div className={`w-32 h-32 rounded-full mb-6 flex items-center justify-center text-white relative ${
              status === 'ringing' || status === 'incoming' ? 'animate-pulse ring-4 ring-blue-500/20' : 'bg-slate-800'
            }`}>
              <div className="absolute inset-0 bg-blue-600 rounded-full blur-xl opacity-20"></div>
              {otherUser?.avatarUrl ? (
                <img src={otherUser.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" />
              ) : (
                <div className="w-full h-full bg-blue-600 rounded-full flex items-center justify-center">
                   <Phone size={48} />
                </div>
              )}
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">{otherUser?.username}</h2>
            <p className="text-slate-400 capitalize font-medium">
              {status === 'incoming' ? `Incoming ${type} call...` : `${type} call ${status === 'ringing' ? 'ringing...' : status}`}
            </p>
            {/* Audio only remote feedback */}
            {type === 'voice' && status === 'active' && (
              <audio ref={remoteVideoRef} autoPlay />
            )}
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-6">
          {status === 'incoming' ? (
            <>
              <button 
                onClick={onReject}
                className="w-16 h-16 bg-red-600 hover:bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-red-500/20 transition-all hover:scale-110"
              >
                <PhoneOff size={28} />
              </button>
              <button 
                onClick={onAccept}
                className="w-16 h-16 bg-green-600 hover:bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-green-500/20 transition-all animate-bounce hover:scale-110"
              >
                {type === 'video' ? <Video size={28} /> : <Phone size={28} />}
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={toggleMute}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                  isMuted ? 'bg-red-500/20 text-red-500' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
              </button>
              
              <button 
                onClick={onEnd}
                className="w-16 h-16 bg-red-600 hover:bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-red-500/20 transition-all hover:scale-110"
              >
                <PhoneOff size={28} />
              </button>

              {type === 'video' && (
                <button 
                  onClick={toggleVideo}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    isVideoOff ? 'bg-red-500/20 text-red-500' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {isVideoOff ? <VideoOff size={24} /> : <Video size={24} />}
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <style jsx>{`
        .mirror {
          transform: scaleX(-1);
        }
      `}</style>
    </div>
  )
}
