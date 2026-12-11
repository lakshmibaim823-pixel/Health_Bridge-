
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Heart,
  Droplet,
  ClipboardList,
  CheckCircle,
  Clock,
  LogOut,
  RefreshCw,
  Bell,
  UserCircle,
  Award,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import HealthBridgeChatbot from "../components/HealthBridgeChatbot";
import "./DonorDashboard.css";

export default function DonorDashboard() {
  const navigate = useNavigate();

  const [donorName, setDonorName] = useState("Donor");
  const [bloodGroup, setBloodGroup] = useState("");
  const [requests, setRequests] = useState([]);
  const [myResponses, setMyResponses] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData?.user) {
        navigate("/donor-login");
        return;
      }

      const user = authData.user;

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();

      if (profileError) throw profileError;

      setDonorName(
        profile?.full_name ||
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        "Donor"
      );

      const { data: donor, error: donorError } =
        await supabase
          .from("donors")
          .select("id, blood_group")
          .eq("user_id", user.id)
          .single();

      if (donorError) throw donorError;

      setBloodGroup(donor.blood_group || "");

      const { data: requestData, error: requestError } =
        await supabase
          .from("blood_requests")
          .select("id")
          .eq("blood_group", donor.blood_group)
          .eq("status", "pending");

      if (requestError) throw requestError;

      setRequests(requestData || []);

      const { data: responseData, error: responseError } =
        await supabase
          .from("donor_responses")
          .select(
            "id, request_id, response_status, journey_status"
          )
          .eq("donor_id", donor.id);

      if (responseError) throw responseError;

      setMyResponses(responseData || []);

      const { data: notificationData, error: notificationError } =
        await supabase
          .from("notifications")
          .select("id, is_read")
          .eq("user_id", user.id);

      if (notificationError) throw notificationError;

      setUnreadCount(
        (notificationData || []).filter(
          (item) => !item.is_read
        ).length
      );

    } catch (err) {
      console.error("Donor dashboard error:", err);
      setError(
        err.message || "Unable to load donor dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      await supabase.auth.signOut();
      navigate("/");
    } catch (err) {
      console.error("Logout error:", err);
      setError("Unable to log out. Please try again.");
    }
  }

  const acceptedCount = myResponses.filter(
    (item) => item.response_status?.toLowerCase() === "accepted"
  ).length;

  const pendingCount = myResponses.filter(
    (item) => item.response_status?.toLowerCase() === "pending"
  ).length;

  return (
    <div className="donor-dashboard">

      {/* Sidebar */}
      <aside className="donor-sidebar">

        <h2>
          <Droplet size={25} />
          Health Bridge
        </h2>

        <div className="donor-sidebar-links">

          <Link to="/donor-dashboard" className="active">
            Overview
          </Link>

          <Link to="/donor-blood-requests">
            <Droplet size={16} />
            Blood Requests
          </Link>

          <Link to="/donor-my-responses">
            <ClipboardList size={16} />
            My Responses
          </Link>

          <Link to="/donor-my-profile">
            <UserCircle size={16} />
            My Profile
          </Link>

          <Link to="/donor-certificates">
            <Award size={16} />
            My Certificates
          </Link>

          <Link to="/donor-notifications">
            <Bell size={16} />
            Notifications

            {unreadCount > 0 && (
              <span className="donor-notification-badge">
                {unreadCount}
              </span>
            )}
          </Link>

        </div>

        <button onClick={logout} className="donor-logout">
          <LogOut size={18} />
          Logout
        </button>

      </aside>

      {/* Main dashboard */}
      <main className="donor-main">

        <header className="donor-header">

          <div>
            <p>Donor Portal</p>
            <h1>Welcome, {donorName}!</h1>
          </div>

          <button
            className="donor-refresh"
            onClick={loadDashboard}
            disabled={loading}
            title="Refresh dashboard"
          >
            <RefreshCw size={19} />
          </button>

        </header>

        {/* Welcome banner */}
        <section className="donor-welcome">

          <div>
            <h2>Be Someone's Lifeline ❤️</h2>

            <p>
              Your one donation can make a big difference.
            </p>

            <span>
              Blood Group: {bloodGroup || "Not available"}
            </span>
          </div>

          <Heart size={60} />

        </section>

        {error && (
          <p className="donor-error">{error}</p>
        )}

        {/* Summary cards */}
        <section className="donor-stats">

          <div className="donor-stat-card">
            <Droplet />
            <p>Available Requests</p>
            <h2>{loading ? "..." : requests.length}</h2>
          </div>

          <div className="donor-stat-card">
            <ClipboardList />
            <p>My Responses</p>
            <h2>{loading ? "..." : myResponses.length}</h2>
          </div>

          <div className="donor-stat-card">
            <CheckCircle />
            <p>Accepted</p>
            <h2>{loading ? "..." : acceptedCount}</h2>
          </div>

          <div className="donor-stat-card">
            <Clock />
            <p>Pending</p>
            <h2>{loading ? "..." : pendingCount}</h2>
          </div>

        </section>

        {/* Quick navigation */}
        <section className="donor-requests-section">

          <h2>Quick Access</h2>

          <p>
            Select a section to manage your donor activities.
          </p>

          <div className="donor-quick-links">

            <button onClick={() => navigate("/donor-blood-requests")}>
              <Droplet size={22} />
              <span>
                <strong>Blood Requests</strong>
                <small>
                  View matching blood requirements
                </small>
              </span>
            </button>

            <button onClick={() => navigate("/donor-my-responses")}>
              <ClipboardList size={22} />
              <span>
                <strong>My Responses</strong>
                <small>
                  Check your response and journey status
                </small>
              </span>
            </button>

            <button onClick={() => navigate("/donor-my-profile")}>
              <UserCircle size={22} />
              <span>
                <strong>My Profile</strong>
                <small>
                  View and edit your donor information
                </small>
              </span>
            </button>

            <button onClick={() => navigate("/donor-certificates")}>
              <Award size={22} />
              <span>
                <strong>My Certificates</strong>
                <small>
                  View and download your verified donation certificates
                </small>
              </span>
            </button>

            <button onClick={() => navigate("/donor-notifications")}>
              <Bell size={22} />
              <span>
                <strong>Notifications</strong>
                <small>
                  View hospital updates and alerts
                </small>
              </span>
            </button>

          </div>

        </section>

      </main>

      {/* HealthBridge AI Donor Assistant */}
      <HealthBridgeChatbot role="donor" />

    </div>
  );
}
