
import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)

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

  const activeChat = allChats.find(
    chat => chat.id === activeChatId
  )

  const chats = activeChat ? activeChat.messages : []

  useEffect(() => {
    localStorage.setItem(
      'manish-ai-all-chats',
      JSON.stringify(allChats)
    )
  }, [allChats])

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

  function speakReply(text) {
    if (!('speechSynthesis' in window)) return

    window.speechSynthesis.cancel()

    const speech = new SpeechSynthesisUtterance(text)
    speech.lang = /[\u0900-\u097F]/.test(text)
      ? 'hi-IN'
      : 'en-US'

    window.speechSynthesis.speak(speech)
  }

  function startVoiceInput() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert('Voice input is not supported in this browser.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'hi-IN'
    recognition.continuous = false

    recognition.onstart = () => setListening(true)

    recognition.onresult = event => {
      setMessage(event.results[0][0].transcript)
    }

    recognition.onerror = event => {
      alert('Voice Error: ' + event.error)
    }

    recognition.onend = () => setListening(false)

    recognition.start()
  }

  async function sendMessage() {
    if (!message.trim() || loading) return

    let chatId = activeChatId

    if (!chatId) {
      chatId = Date.now()

      const newChat = {
        id: chatId,
        title: message.trim().slice(0, 30),
        messages: []
      }

      setAllChats(prev => [newChat, ...prev])
      setActiveChatId(chatId)
    }

    const userMessage = message.trim()

    const updatedChats = [
      ...chats,
      { role: 'user', content: userMessage }
    ]

    setAllChats(prev =>
      prev.map(chat =>
        chat.id === chatId
          ? {
              ...chat,
              title: chat.messages.length === 0
                ? userMessage.slice(0, 30)
                : chat.title,
              messages: updatedChats
            }
          : chat
      )
    )

    setMessage('')
    setLoading(true)

    try {
      const response = await fetch('/ollama/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama3.2:1b',
          messages: updatedChats,
          stream: false
        })
      })

      if (!response.ok) {
        throw new Error('AI server error: ' + response.status)
      }

      const data = await response.json()
      const aiReply = data.message.content

      updateMessages(chatId, [
        ...updatedChats,
        { role: 'assistant', content: aiReply }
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

  function clearAllChats() {
    setAllChats([])
    setActiveChatId(null)
    window.speechSynthesis.cancel()
  }

  return (
    <div className="app">

      <aside className="sidebar">
        <div className="logo">🤖 Manish AI</div>

        <button className="new-chat" onClick={createNewChat}>
          + New Chat
        </button>

        <h3>Chat History</h3>

        {allChats.map(chat => (
          <button
            key={chat.id}
            className="new-chat"
            style={{
              marginTop: '8px',
              background: activeChatId === chat.id
                ? '#374151'
                : '#1f2937'
            }}
            onClick={() => setActiveChatId(chat.id)}
          >
            {chat.title}
          </button>
        ))}

        <button
          className="new-chat"
          style={{ marginTop: '20px', background: '#991b1b' }}
          onClick={clearAllChats}
        >
          Clear All Chats
        </button>
      </aside>

      <main className="chat-area">

        <header className="header">
          Manish AI — Your Personal Assistant
        </header>

        <section className="messages">
          {chats.length === 0 && (
            <h2 style={{ textAlign: 'center', marginTop: '100px' }}>
              Hello! Welcome to Manish AI 👋
              <p style={{ fontSize: '15px', marginTop: '15px' }}>
                How can I help you today?
              </p>
            </h2>
          )}

          {chats.map((chat, index) => (
            <div
              key={index}
              className={`message ${chat.role}`}
            >
              <b>
                {chat.role === 'user' ? 'You' : 'Manish AI'}
              </b>
              <p>{chat.content}</p>
            </div>
          ))}

          {loading && (
            <p style={{ textAlign: 'center' }}>
              Manish AI is thinking...
            </p>
          )}
        </section>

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

          <button onClick={startVoiceInput}>
            {listening ? '🎤 Listening' : '🎤'}
          </button>

          <button onClick={sendMessage} disabled={loading}>
            {loading ? '...' : 'Send'}
          </button>

          <button onClick={() => window.speechSynthesis.cancel()}>
            🔇
          </button>
        </div>

      </main>
    </div>
  )
}

export default App
