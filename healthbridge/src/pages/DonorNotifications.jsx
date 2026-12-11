
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  ArrowLeft,
  Mail,
  MailOpen,
  RefreshCw,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./DonorNotifications.css";

export default function DonorNotifications() {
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
      console.error(err);
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  async function markAsRead(notificationId) {
    setError("");

    try {
      const { error: updateError } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId);

      if (updateError) throw updateError;

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? { ...item, is_read: true }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to mark notification as read.");
    }
  }

  async function markAllAsRead() {
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please log in again.");

      const { error: updateError } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", authData.user.id)
        .eq("is_read", false);

      if (updateError) throw updateError;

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
    <div className="donor-notifications-page">
      <div className="donor-notifications-container">

        <button
          className="donor-notifications-back"
          onClick={() => navigate("/donor-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="donor-notifications-header">
          <div className="donor-notifications-title">
            <div className="donor-notifications-icon">
              <Bell size={27} />
            </div>
            <div>
              <h1>Notifications</h1>
              <p>Your blood donation updates and alerts.</p>
            </div>
          </div>

          <button
            className="donor-notifications-refresh"
            onClick={loadNotifications}
            disabled={loading}
            title="Refresh notifications"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        <div className="donor-notifications-summary">
          <div>
            <span>Total Notifications</span>
            <h2>{notifications.length}</h2>
          </div>

          <div>
            <span>Unread Notifications</span>
            <h2>{unreadCount}</h2>
          </div>
        </div>

        <div className="donor-notifications-list-heading">
          <h2>All Notifications</h2>

          {unreadCount > 0 && (
            <button onClick={markAllAsRead}>
              <MailOpen size={16} />
              Mark all as read
            </button>
          )}
        </div>

        {error && (
          <p className="donor-notifications-error">{error}</p>
        )}

        {loading ? (
          <div className="donor-notifications-empty">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="donor-notifications-empty">
            <Bell size={42} />
            <h3>No notifications yet</h3>
            <p>Your updates will appear here.</p>
          </div>
        ) : (
          <div className="donor-notifications-list">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`donor-notification-card ${
                  notification.is_read ? "read" : "unread"
                }`}
              >
                <div className="donor-notification-icon">
                  {notification.is_read ? (
                    <MailOpen size={21} />
                  ) : (
                    <Mail size={21} />
                  )}
                </div>

                <div className="donor-notification-content">
                  <h3>{notification.title}</h3>
                  <p>{notification.message}</p>
                  <span>
                    {notification.created_at
                      ? new Date(notification.created_at).toLocaleString()
                      : ""}
                  </span>
                </div>

                {!notification.is_read && (
                  <button
                    className="donor-mark-read-button"
                    onClick={() => markAsRead(notification.id)}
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
