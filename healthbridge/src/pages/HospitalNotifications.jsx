
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ArrowLeft, RefreshCw, CheckCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./HospitalNotifications.css";

function HospitalNotifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        navigate("/hospital-login");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", authData.user.id)
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setNotifications(data || []);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  const markAsRead = async (id) => {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    loadNotifications();
  };

  const markAllAsRead = async () => {
    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", authData.user.id)
      .eq("is_read", false);

    if (error) {
      setError(error.message);
      return;
    }

    loadNotifications();
  };

  return (
    <div className="hospital-notifications-page">
      <div className="hospital-notifications-container">

        <button
          className="hospital-back-button"
          onClick={() => navigate("/hospital-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="hospital-notifications-header">
          <div className="hospital-notification-heading">
            <Bell size={30} />
            <div>
              <h1>Hospital Notifications</h1>
              <p>Updates about donor responses and blood requests.</p>
            </div>
          </div>

          <button
            className="hospital-refresh-button"
            onClick={loadNotifications}
            title="Refresh notifications"
          >
            <RefreshCw size={19} />
          </button>
        </div>

        <div className="hospital-notification-stats">
          <div className="hospital-stat-card">
            <span>Total Notifications</span>
            <h2>{notifications.length}</h2>
          </div>

          <div className="hospital-stat-card">
            <span>Unread Notifications</span>
            <h2>{unreadCount}</h2>
          </div>
        </div>

        <div className="hospital-notification-list-header">
          <h2>All Notifications</h2>

          {unreadCount > 0 && (
            <button onClick={markAllAsRead}>
              <CheckCheck size={17} />
              Mark all as read
            </button>
          )}
        </div>

        {error && (
          <p className="hospital-notification-error">{error}</p>
        )}

        {loading ? (
          <div className="hospital-empty-notifications">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="hospital-empty-notifications">
            <Bell size={36} />
            <h3>No notifications yet</h3>
            <p>Donor response updates will appear here.</p>
          </div>
        ) : (
          <div className="hospital-notification-items">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={`hospital-notification-card ${
                  !item.is_read ? "unread" : ""
                }`}
              >
                <div className="hospital-notification-icon">
                  <Bell size={22} />
                </div>

                <div className="hospital-notification-content">
                  <h3>{item.title}</h3>
                  <p>{item.message}</p>

                  <small>
                    {new Date(item.created_at).toLocaleString()}
                  </small>
                </div>

                {!item.is_read && (
                  <button
                    className="hospital-mark-read-button"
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

export default HospitalNotifications;
