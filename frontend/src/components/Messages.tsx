import { useCallback, useEffect, useState, type FormEvent } from "react";
import apiClient from "../api/client";
import "./Messages.css";

type Contact = {
  id: number;
  name: string;
};

type Message = {
  id: number;
  sender: number;
  recipient: number;
  sender_name: string;
  recipient_name: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

type MessageResponse = {
  results: Message[];
};

export default function Messages() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadUnread = useCallback(async () => {
    const response = await apiClient.get("/messages/unread/");
    setUnread(response.data.unread);
  }, []);

  useEffect(() => {
    let active = true;

    apiClient.get<Contact[]>("/messages/contacts/")
      .then(({ data }) => {
        if (active) setContacts(data);
      })
      .catch(() => {
        if (active) setError("Unable to load contacts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    const refresh = () => {
      void loadUnread().catch(() => {});
    };

    refresh();
    const timer = window.setInterval(refresh, 5000);
    return () => window.clearInterval(timer);
  }, [loadUnread]);

  useEffect(() => {
    if (selected === null) return;

    let active = true;

    async function refresh() {
      try {
        const { data } = await apiClient.get<MessageResponse>(
          "/messages/",
          { params: { contact: selected } }
        );

        if (!active) return;

        setMessages([...data.results].reverse());

        await Promise.all(
          data.results
            .filter(m => m.sender === selected && !m.read_at)
            .map(m => apiClient.post(`/messages/${m.id}/read/`))
        );

        if (active) await loadUnread();
      } catch {
        if (active) setError("Unable to refresh conversation.");
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 5000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selected, loadUnread]);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();

    if (selected === null || !body.trim() || sending) return;

    setSending(true);
    setError("");

    try {
      const { data } = await apiClient.post<Message>(
        "/messages/",
        { recipient: selected, body: body.trim() }
      );

      setMessages(previous =>
        previous.some(m => m.id === data.id)
          ? previous
          : [...previous, data]
      );

      setBody("");
    } catch {
      setError("Message could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="sq-messages">
      <header className="sq-message-header">
        <h2>Messages</h2>
        <span>{unread} unread</span>
      </header>

      {error && <p role="alert">{error}</p>}

      <div className="sq-message-layout">
        <aside className="sq-message-contacts">
          <h3>Contacts</h3>

          {loading && <p>Loading contacts...</p>}

          {!loading && contacts.length === 0 && (
            <p>No available contacts.</p>
          )}

          {contacts.map(contact => (
            <button
              key={contact.id}
              type="button"
              disabled={sending}
              aria-pressed={selected === contact.id}
              className={selected === contact.id ? "active" : ""}
              onClick={() => {
                if (selected !== contact.id) {
                  setMessages([]);
                  setBody("");
                  setError("");
                  setSelected(contact.id);
                }
              }}
            >
              {contact.name}
            </button>
          ))}
        </aside>

        <div className="sq-conversation">
          {selected === null ? (
            <p>Select a contact to start a conversation.</p>
          ) : (
            <>
              <h3>
                {contacts.find(c => c.id === selected)?.name}
              </h3>

              <div className="sq-message-history" role="log">
                {messages.length === 0 && (
                  <p>No messages yet.</p>
                )}

                {messages.map(message => (
                  <div
                    key={message.id}
                    className={
                      message.sender === selected
                        ? "sq-bubble received"
                        : "sq-bubble sent"
                    }
                  >
                    <strong>{message.sender_name}</strong>
                    <p>{message.body}</p>
                    <small>
                      {new Date(message.created_at).toLocaleString()}
                    </small>
                  </div>
                ))}
              </div>

              <form onSubmit={sendMessage}>
                <label htmlFor="sq-message-body">
                  Write a message
                </label>

                <textarea
                  id="sq-message-body"
                  name="message"
                  value={body}
                  onChange={event => setBody(event.target.value)}
                  maxLength={4000}
                  placeholder="Type your message..."
                  required
                />

                <button
                  type="submit"
                  disabled={sending || !body.trim()}
                >
                  {sending ? "Sending..." : "Send message"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
