
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ArrowLeft, Mail, MailOpen, RefreshCw } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./Notifications.css";

export default function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        navigate("/donor-login");
        return;
      }

      const { data, error: notificationError } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });

      if (notificationError) throw notificationError;

      setNotifications(data || []);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  async function markAsRead(id) {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id);

      if (error) throw error;

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, is_read: true } : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to update notification.");
    }
  }

  async function markAllAsRead() {
    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please log in again.");

      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", authData.user.id)
        .eq("is_read", false);

      if (error) throw error;

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, is_read: true }))
      );
    } catch (err) {
      setError(err.message || "Unable to update notifications.");
    }
  }

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  return (
    <div className="notifications-page">
      <div className="notifications-container">

        <button
          className="notifications-back"
          onClick={() => navigate("/donor-dashboard")}
        >
          <ArrowLeft size={19} />
          Back to Dashboard
        </button>

        <div className="notifications-header">
          <div className="notifications-title">
            <div className="notifications-title-icon">
              <Bell size={27} />
            </div>
            <div>
              <h1>Notifications</h1>
              <p>Stay updated with your blood donation activities.</p>
            </div>
          </div>

          <button
            className="notifications-refresh"
            onClick={loadNotifications}
            disabled={loading}
          >
            <RefreshCw size={18} />
          </button>
        </div>

        <div className="notifications-summary">
          <div>
            <span>Total Notifications</span>
            <h2>{notifications.length}</h2>
          </div>
          <div>
            <span>Unread Notifications</span>
            <h2>{unreadCount}</h2>
          </div>
        </div>

        <div className="notifications-list-heading">
          <h2>All Notifications</h2>

          {unreadCount > 0 && (
            <button onClick={markAllAsRead}>
              Mark all as read
            </button>
          )}
        </div>

        {error && (
          <div className="notifications-error">{error}</div>
        )}

        {loading ? (
          <div className="notifications-empty">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="notifications-empty">
            <Bell size={45} />
            <h3>No notifications yet</h3>
            <p>Your updates will appear here.</p>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={`notification-item ${
                  item.is_read ? "read" : "unread"
                }`}
              >
                <div className="notification-item-icon">
                  {item.is_read ? (
                    <MailOpen size={22} />
                  ) : (
                    <Mail size={22} />
                  )}
                </div>

                <div className="notification-item-content">
                  <h3>{item.title}</h3>
                  <p>{item.message}</p>
                  <span>
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>

                {!item.is_read && (
                  <button
                    className="notification-read-button"
                    onClick={() => markAsRead(item.id)}
                  >
                    Mark as read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
