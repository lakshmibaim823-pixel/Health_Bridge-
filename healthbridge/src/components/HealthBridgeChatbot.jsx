
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  Bot,
  X,
  Send,
  MessageCircle,
  User,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import "./HealthBridgeChatbot.css";

export default function HealthBridgeChatbot({ role = "donor" }) {
  const isHospital = role === "hospital";

  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);

  const suggestions = isHospital
    ? [
        "How do I create a blood request?",
        "How do I accept a donor?",
        "How do I verify a donation?",
        "How can I track a donor?",
      ]
    : [
        "How do I start my donation journey?",
        "How do I accept a blood request?",
        "How do I confirm hospital arrival?",
        "How can I download my certificate?",
      ];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  async function sendMessage(text = message) {
    const question = text.trim();

    if (!question || loading) return;

    setError("");
    setMessage("");

    const updatedMessages = [
      ...messages,
      {
        role: "user",
        content: question,
      },
    ];

    setMessages(updatedMessages);
    setLoading(true);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("healthbridge-chat", {
          body: {
            role: isHospital ? "hospital" : "donor",
            messages: updatedMessages.slice(-10),
          },
        });

      if (functionError) {
        throw new Error(
          functionError.message || "Unable to connect to AI."
        );
      }

      if (!data?.answer) {
        throw new Error(
          data?.error || "The AI did not return an answer."
        );
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.answer,
        },
      ]);
    } catch (err) {
      console.error("HealthBridge chatbot error:", err);
      setError(
        err.message || "Unable to get an answer. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage();
  }

  function clearChat() {
    setMessages([]);
    setError("");
    setMessage("");
  }

  return (
    <>
      {!isOpen && (
        <button
          className="hb-chat-launcher"
          onClick={() => setIsOpen(true)}
          aria-label="Open HealthBridge AI Assistant"
          title="Chat with HealthBridge AI"
        >
          <MessageCircle size={27} />
          <span>AI Assistant</span>
          <i />
        </button>
      )}

      {isOpen && (
        <section
          className="hb-chat-window"
          aria-label="HealthBridge AI Assistant"
        >
          <header className="hb-chat-header">
            <div className="hb-chat-brand">
              <div className="hb-chat-avatar">
                <Bot size={25} />
              </div>

              <div>
                <h3>HealthBridge AI</h3>
                <p>
                  <span className="hb-online-dot" />
                  {isHospital
                    ? "Hospital Assistant"
                    : "Donor Assistant"}
                </p>
              </div>
            </div>

            <div className="hb-chat-header-actions">
              <button
                type="button"
                onClick={clearChat}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <RotateCcw size={18} />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chatbot"
                aria-label="Close chatbot"
              >
                <X size={21} />
              </button>
            </div>
          </header>

          <div className="hb-chat-messages">
            {messages.length === 0 && (
              <div className="hb-chat-welcome">
                <div className="hb-welcome-icon">
                  <Sparkles size={27} />
                </div>

                <h3>
                  Hello! Welcome to HealthBridge.
                </h3>

                <p>
                  I'm your AI assistant. Ask me anything
                  about the HealthBridge application.
                </p>

                <div className="hb-chat-suggestions">
                  <strong>Try asking:</strong>

                  {suggestions.map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => sendMessage(item)}
                      disabled={loading}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((item, index) => (
              <div
                key={`${index}-${item.role}`}
                className={`hb-chat-message ${
                  item.role === "user"
                    ? "hb-user-message"
                    : "hb-ai-message"
                }`}
              >
                <div className="hb-message-avatar">
                  {item.role === "user" ? (
                    <User size={17} />
                  ) : (
                    <Bot size={18} />
                  )}
                </div>

                <div className="hb-message-content">
                  {item.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="hb-chat-message hb-ai-message">
                <div className="hb-message-avatar">
                  <Bot size={18} />
                </div>

                <div className="hb-message-content hb-typing">
                  <span />
                  <span />
                  <span />
                  <small>HealthBridge AI is thinking...</small>
                </div>
              </div>
            )}

            {error && (
              <div className="hb-chat-error">
                {error}
                <button
                  type="button"
                  onClick={() => sendMessage(
                    messages[messages.length - 1]?.content || ""
                  )}
                  disabled={loading || messages.length === 0}
                >
                  Retry
                </button>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <form
            className="hb-chat-input-area"
            onSubmit={handleSubmit}
          >
            <input
              type="text"
              placeholder="Ask your question..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={2000}
              disabled={loading}
            />

            <button
              type="submit"
              disabled={!message.trim() || loading}
              aria-label="Send message"
            >
              <Send size={19} />
            </button>
          </form>

          <footer className="hb-chat-footer">
            AI answers may be inaccurate. For medical decisions,
            consult qualified hospital staff.
          </footer>
        </section>
      )}
    </>
  );
}
