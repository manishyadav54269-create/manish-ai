
import { useState, useEffect, useRef } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [showStudio, setShowStudio] = useState(false)

  const [allChats, setAllChats] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('manish-ai-all-chats') || '[]'
      )
    } catch {
      return []
    }
  })

  const [activeChatId, setActiveChatId] = useState(null)

  // Photo Studio
  const [photo, setPhoto] = useState(null)
  const [rotation, setRotation] = useState(0)
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  const [filter, setFilter] = useState('none')
  const [cropRatio, setCropRatio] = useState('original')

  const fileRef = useRef(null)
  const canvasRef = useRef(null)
  const recognitionRef = useRef(null)

  const activeChat = allChats.find(
    chat => chat.id === activeChatId
  )

  const chats = activeChat ? activeChat.messages : []

  useEffect(() => {
    try {
      localStorage.setItem(
        'manish-ai-all-chats',
        JSON.stringify(allChats)
      )
    } catch {
      console.warn('Chat history could not be saved.')
    }
  }, [allChats])

  // Stop voice recognition when component closes
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort()
      window.speechSynthesis?.cancel()
    }
  }, [])

  function createNewChat() {
    const newChat = {
      id: Date.now(),
      title: 'New Chat',
      messages: []
    }

    setAllChats(prev => [newChat, ...prev])
    setActiveChatId(newChat.id)
    setMessage('')
  }

  function updateMessages(chatId, messages) {
    setAllChats(prev =>
      prev.map(chat =>
        chat.id === chatId
          ? { ...chat, messages }
          : chat
      )
    )
  }

  // Voice Reply
  function speakReply(text) {
    if (!('speechSynthesis' in window)) return

    window.speechSynthesis.cancel()

    const speech = new SpeechSynthesisUtterance(text)

    speech.lang = /[\u0900-\u097F]/.test(text)
      ? 'hi-IN'
      : 'en-US'

    speech.rate = 1
    speech.pitch = 1

    window.speechSynthesis.speak(speech)
  }

  // Voice Input
  function startVoiceInput() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert(
        'Voice input is not supported. Please use Google Chrome.'
      )
      return
    }

    // Prevent multiple microphone sessions
    if (recognitionRef.current) {
      recognitionRef.current.abort()
      recognitionRef.current = null
    }

    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition

    recognition.lang = 'hi-IN'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setListening(true)
    }

    recognition.onresult = event => {
      const transcript =
        event.results?.[0]?.[0]?.transcript

      if (transcript) {
        setMessage(transcript)
      }
    }

    recognition.onerror = event => {
      setListening(false)

      if (event.error === 'no-speech') {
        alert('Awaaz nahi mili. Microphone ke paas bolkar dobara try karo.')
      } else if (event.error === 'not-allowed') {
        alert('Microphone permission Allow karo.')
      } else if (event.error === 'network') {
        alert('Voice recognition ke liye internet connection check karo.')
      } else {
        alert('Voice Error: ' + event.error)
      }
    }

    recognition.onend = () => {
      setListening(false)
      recognitionRef.current = null
    }

    try {
      recognition.start()
    } catch (error) {
      setListening(false)
      recognitionRef.current = null
      alert('Microphone start nahi hua. Dobara try karo.')
    }
  }

  // Send Message
  async function sendMessage() {
    if (!message.trim() || loading) return

    const userMessage = message.trim()
    let chatId = activeChatId

    const updatedChats = [
      ...(activeChat?.messages || []),
      {
        role: 'user',
        content: userMessage
      }
    ]

    if (!chatId) {
      chatId = Date.now()

      const newChat = {
        id: chatId,
        title: userMessage.slice(0, 30),
        messages: updatedChats
      }

      setAllChats(prev => [newChat, ...prev])
      setActiveChatId(chatId)
    } else {
      setAllChats(prev =>
        prev.map(chat =>
          chat.id === chatId
            ? {
                ...chat,
                title:
                  chat.messages.length === 0
                    ? userMessage.slice(0, 30)
                    : chat.title,
                messages: updatedChats
              }
            : chat
        )
      )
    }

    setMessage('')
    setLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: updatedChats
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'AI server error: ' + response.status
        )
      }

      const aiReply =
        data.message?.content || data.reply

      if (!aiReply) {
        throw new Error('AI returned an empty response.')
      }

      updateMessages(chatId, [
        ...updatedChats,
        {
          role: 'assistant',
          content: aiReply
        }
      ])

      speakReply(aiReply)

    } catch (error) {
      updateMessages(chatId, [
        ...updatedChats,
        {
          role: 'assistant',
          content: 'Connection Error: ' + error.message
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  // Clear Chat History
  function clearAllChats() {
    if (!window.confirm('Delete all chat history?')) return

    setAllChats([])
    setActiveChatId(null)
    window.speechSynthesis?.cancel()
  }

  // Photo Upload
  function choosePhoto(event) {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.')
      return
    }

    if (file.size > 15 * 1024 * 1024) {
      alert('Please select an image smaller than 15 MB.')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      setPhoto(reader.result)
      resetPhotoSettings()
    }

    reader.onerror = () => {
      alert('Photo could not be opened.')
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  function resetPhotoSettings() {
    setRotation(0)
    setBrightness(100)
    setContrast(100)
    setFilter('none')
    setCropRatio('original')
  }

  // Crop Dimensions
  function getCropDimensions(width, height) {
    if (cropRatio === 'original') {
      return {
        sx: 0,
        sy: 0,
        sw: width,
        sh: height
      }
    }

    const ratios = {
      square: 1,
      portrait: 4 / 5,
      landscape: 16 / 9
    }

    const ratio = ratios[cropRatio]
    const currentRatio = width / height

    let sw = width
    let sh = height

    if (currentRatio > ratio) {
      sw = height * ratio
    } else {
      sh = width / ratio
    }

    return {
      sx: (width - sw) / 2,
      sy: (height - sh) / 2,
      sw,
      sh
    }
  }

  // Download Edited Photo
  function downloadPhoto() {
    if (!photo) return

    const image = new Image()

    image.onload = () => {
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')

      const crop = getCropDimensions(
        image.width,
        image.height
      )

      const sideways = Math.abs(rotation % 180) === 90

      canvas.width = sideways ? crop.sh : crop.sw
      canvas.height = sideways ? crop.sw : crop.sh

      ctx.save()

      ctx.translate(
        canvas.width / 2,
        canvas.height / 2
      )

      ctx.rotate(rotation * Math.PI / 180)

      let filterValue =
        `brightness(${brightness}%) contrast(${contrast}%)`

      if (filter === 'grayscale') {
        filterValue += ' grayscale(100%)'
      }

      if (filter === 'sepia') {
        filterValue += ' sepia(100%)'
      }

      if (filter === 'blur') {
        filterValue += ' blur(2px)'
      }

      ctx.filter = filterValue

      ctx.drawImage(
        image,
        crop.sx,
        crop.sy,
        crop.sw,
        crop.sh,
        -crop.sw / 2,
        -crop.sh / 2,
        crop.sw,
        crop.sh
      )

      ctx.restore()

      try {
        const link = document.createElement('a')

        link.download = 'manish-ai-edited-photo.png'
        link.href = canvas.toDataURL('image/png')
        link.click()
      } catch {
        alert('Photo download failed. Please try another image.')
      }
    }

    image.onerror = () => {
      alert('Could not process this photo.')
    }

    image.src = photo
  }

  const previewFilter = `
    brightness(${brightness}%)
    contrast(${contrast}%)
    ${filter === 'grayscale' ? 'grayscale(100%)' : ''}
    ${filter === 'sepia' ? 'sepia(100%)' : ''}
    ${filter === 'blur' ? 'blur(2px)' : ''}
  `

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="logo">
          🤖 Manish AI
        </div>

        <button
          className="new-chat"
          onClick={createNewChat}
        >
          + New Chat
        </button>

        <h3>Chat History</h3>

        <div className="history-list">
          {allChats.map(chat => (
            <button
              key={chat.id}
              className="history-chat"
              style={{
                background:
                  activeChatId === chat.id
                    ? '#374151'
                    : '#1f2937'
              }}
              onClick={() => setActiveChatId(chat.id)}
            >
              {chat.title}
            </button>
          ))}
        </div>

        <button
          className="clear-chats"
          onClick={clearAllChats}
        >
          Clear All Chats
        </button>

      </aside>

      {/* Main Chat */}
      <main className="chat-area">

        <header className="header">
          🤖 Manish AI — Your Personal Assistant
        </header>

        <section className="messages">

          {chats.length === 0 && (
            <div className="welcome">
              <h2>Hello! Welcome to Manish AI 👋</h2>
              <p>How can I help you today?</p>
            </div>
          )}

          {chats.map((chat, index) => (
            <div
              key={index}
              className={`message ${chat.role}`}
            >
              <b>
                {chat.role === 'user'
                  ? 'You'
                  : 'Manish AI'}
              </b>

              <p>{chat.content}</p>
            </div>
          ))}

          {loading && (
            <p className="thinking">
              Manish AI is thinking...
            </p>
          )}

        </section>

        {/* Photo Studio */}
        {showStudio && (
          <section className="photo-studio">

            <div className="studio-heading">
              <h2>📸 Manish AI Photo Studio</h2>

              <button
                onClick={() => setShowStudio(false)}
              >
                ✕
              </button>
            </div>

            <button
              className="studio-button"
              onClick={() => fileRef.current?.click()}
            >
              📁 Choose Photo
            </button>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={choosePhoto}
              hidden
            />

            {photo && (
              <>
                <div className="photo-preview">
                  <img
                    src={photo}
                    alt="Photo preview"
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      filter: previewFilter
                    }}
                  />
                </div>

                <div className="studio-controls">

                  <h3>✂️ Crop Photo</h3>

                  <div className="control-buttons">
                    <button onClick={() => setCropRatio('original')}>
                      Original
                    </button>

                    <button onClick={() => setCropRatio('square')}>
                      Square 1:1
                    </button>

                    <button onClick={() => setCropRatio('portrait')}>
                      Portrait 4:5
                    </button>

                    <button onClick={() => setCropRatio('landscape')}>
                      Landscape 16:9
                    </button>
                  </div>

                  <p className="control-note">
                    Crop is applied from the centre when you download.
                  </p>

                  <h3>🔄 Rotate Photo</h3>

                  <div className="control-buttons">
                    <button onClick={() => setRotation(r => r - 90)}>
                      ↶ Left
                    </button>

                    <button onClick={() => setRotation(r => r + 90)}>
                      ↷ Right
                    </button>

                    <button onClick={() => setRotation(0)}>
                      Reset
                    </button>
                  </div>

                  <h3>☀️ Brightness: {brightness}%</h3>

                  <input
                    className="studio-slider"
                    type="range"
                    min="20"
                    max="200"
                    value={brightness}
                    onChange={e =>
                      setBrightness(Number(e.target.value))
                    }
                  />

                  <h3>◐ Contrast: {contrast}%</h3>

                  <input
                    className="studio-slider"
                    type="range"
                    min="20"
                    max="200"
                    value={contrast}
                    onChange={e =>
                      setContrast(Number(e.target.value))
                    }
                  />

                  <h3>🎨 Photo Filters</h3>

                  <div className="control-buttons">
                    <button onClick={() => setFilter('none')}>
                      Original
                    </button>

                    <button onClick={() => setFilter('grayscale')}>
                      B&W
                    </button>

                    <button onClick={() => setFilter('sepia')}>
                      Vintage
                    </button>

                    <button onClick={() => setFilter('blur')}>
                      Soft Blur
                    </button>
                  </div>

                  <div className="control-buttons download-buttons">

                    <button
                      className="download-button"
                      onClick={downloadPhoto}
                    >
                      ⬇ Download Edited Photo
                    </button>

                    <button onClick={resetPhotoSettings}>
                      Reset All
                    </button>

                  </div>

                </div>
              </>
            )}

            <canvas ref={canvasRef} hidden />

          </section>
        )}

        {/* Input Area */}
        <div className="input-area">

          <input
            type="text"
            placeholder="Message Manish AI..."
            value={message}
            onChange={e => setMessage(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') sendMessage()
            }}
          />

          <button
            onClick={startVoiceInput}
            disabled={listening}
            title="Speak to Manish AI"
          >
            {listening ? '🎤 Listening...' : '🎤'}
          </button>

          <button
            onClick={() => setShowStudio(v => !v)}
          >
            📸 Photo Studio
          </button>

          <button
            onClick={sendMessage}
            disabled={loading}
          >
            {loading ? '...' : 'Send'}
          </button>

          <button
            onClick={() => window.speechSynthesis?.cancel()}
            title="Stop voice reply"
          >
            🔇
          </button>

        </div>

      </main>
    </div>
  )
}

export default App
