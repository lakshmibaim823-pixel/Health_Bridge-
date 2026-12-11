
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Activity,
  Droplet,
  ClipboardList,
  CheckCircle,
  Clock,
  Plus,
  LogOut,
  Hospital,
  Bell,
  UserCircle,
  AlertTriangle,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import HealthBridgeChatbot from "../components/HealthBridgeChatbot";
import "./HospitalDashboard.css";

export default function HospitalDashboard() {
  const navigate = useNavigate();

  const [hospitalName, setHospitalName] = useState("Hospital");
  const [requests, setRequests] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [donatedUnits, setDonatedUnits] = useState({});
  const [acceptedCount, setAcceptedCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [emergencyCount, setEmergencyCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        navigate("/hospital-login");
        return;
      }

      const { data: hospital, error: hospitalError } =
        await supabase
          .from("hospitals")
          .select("id, hospital_name")
          .eq("user_id", user.id)
          .maybeSingle();

      if (hospitalError) throw hospitalError;

      if (!hospital) {
        setError("Hospital profile not found.");
        return;
      }

      setHospitalName(hospital.hospital_name || "Hospital");

      // Fetch this hospital's requests.
      const { data: requestData, error: requestError } =
        await supabase
          .from("blood_requests")
          .select("*")
          .eq("hospital_id", hospital.id)
          .order("created_at", { ascending: false });

      if (requestError) throw requestError;

      const hospitalRequests = requestData || [];
      setRequests(hospitalRequests);

      let units = {};
      let acceptedRequestIds = new Set();

      if (hospitalRequests.length > 0) {
        const requestIds = hospitalRequests.map(
          (request) => request.id
        );

        // Get donor responses.
        const { data: responseData, error: responseError } =
          await supabase
            .from("donor_responses")
            .select("request_id, response_status")
            .in("request_id", requestIds);

        if (responseError) throw responseError;

        acceptedRequestIds = new Set(
          (responseData || [])
            .filter(
              (response) =>
                response.response_status?.toLowerCase() === "accepted"
            )
            .map((response) => response.request_id)
        );

        // Get verified donation records.
        const { data: donationData, error: donationError } =
          await supabase
            .from("donations")
            .select("request_id, units_donated")
            .in("request_id", requestIds)
            .eq("verification_state", "verified");

        if (donationError) throw donationError;

        (donationData || []).forEach((donation) => {
          units[donation.request_id] =
            (units[donation.request_id] || 0) +
            Number(donation.units_donated || 0);
        });
      }

      setDonatedUnits(units);

      // Calculate request statistics.
      let accepted = 0;
      let pending = 0;
      let completed = 0;
      let emergency = 0;

      hospitalRequests.forEach((request) => {
        const required = Number(request.units_required || 0);
        const donated = units[request.id] || 0;

        const isCompleted =
          required > 0 && donated >= required;

        if (isCompleted) {
          completed++;
        } else if (acceptedRequestIds.has(request.id)) {
          accepted++;
        } else {
          pending++;
        }

        if (
          request.urgency?.toLowerCase() === "critical" &&
          !isCompleted
        ) {
          emergency++;
        }
      });

      setAcceptedCount(accepted);
      setPendingCount(pending);
      setCompletedCount(completed);
      setEmergencyCount(emergency);

      // Fetch unread notifications.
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
      console.error("Hospital dashboard error:", err);
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/");
  }

  function getRequestStatus(request) {
    const required = Number(request.units_required || 0);
    const donated = donatedUnits[request.id] || 0;

    if (required > 0 && donated >= required) {
      return "completed";
    }

    return request.status || "pending";
  }

  // Only requests created within the last 3 hours.
  const threeHoursAgo =
    Date.now() - 3 * 60 * 60 * 1000;

  const recentRequests = requests
    .filter((request) => {
      if (!request.created_at) return false;

      const createdTime = new Date(request.created_at).getTime();

      return (
        Number.isFinite(createdTime) &&
        createdTime >= threeHoursAgo
      );
    })
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
    );

  return (
    <div className="hospital-dashboard">

      {/* Sidebar */}
      <aside className="hospital-sidebar">
        <h2>
          <Droplet size={25} /> Health Bridge
        </h2>

        <div className="sidebar-links">
          <Link className="active" to="/hospital-dashboard">
            Overview
          </Link>

          <Link to="/hospital-blood-requests">
            Blood Requests
          </Link>

          <Link to="/hospital-emergency-requests">
            Emergency Requests
          </Link>

          <Link to="/hospital-responses">
            Donor Responses
          </Link>

          <Link to="/hospital-notifications">
            <Bell size={16} /> Notifications

            {unreadCount > 0 && (
              <span className="hospital-unread-badge">
                {unreadCount}
              </span>
            )}
          </Link>

          <Link to="/hospital-profile">
            <UserCircle size={16} /> Hospital Profile
          </Link>
        </div>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          <LogOut size={18} /> Logout
        </button>
      </aside>

      {/* Main dashboard */}
      <main className="hospital-main">

        <header className="dashboard-header">
          <div>
            <p>Hospital Portal</p>
            <h1>Welcome, {hospitalName}</h1>
          </div>

          <button
            className="hospital-header-notification"
            onClick={() => navigate("/hospital-notifications")}
            title="View notifications"
          >
            <Bell size={23} />

            {unreadCount > 0 && (
              <span>{unreadCount}</span>
            )}
          </button>
        </header>

        {/* Welcome banner */}
        <section className="dashboard-welcome">
          <div>
            <h2>Save Lives With Every Request</h2>
            <p>
              Manage blood requests and connect with available donors.
            </p>
          </div>

          <Hospital size={65} />
        </section>

        {error && (
          <div className="hospital-dashboard-error">
            {error}
          </div>
        )}

        {/* Statistics */}
        <section className="stats-grid" id="overview">
          <div className="stat-card">
            <ClipboardList />
            <p>Total Requests</p>
            <h2>{loading ? "..." : requests.length}</h2>
          </div>

          <div className="stat-card">
            <Activity />
            <p>Emergency Requests</p>
            <h2>{loading ? "..." : emergencyCount}</h2>
          </div>

          <div className="stat-card">
            <Clock />
            <p>Pending Requests</p>
            <h2>{loading ? "..." : pendingCount}</h2>
          </div>

          <div className="stat-card">
            <CheckCircle />
            <p>Accepted Requests</p>
            <h2>{loading ? "..." : acceptedCount}</h2>
          </div>

          <div className="stat-card">
            <CheckCircle />
            <p>Completed Requests</p>
            <h2>{loading ? "..." : completedCount}</h2>
          </div>
        </section>

        {/* Recent requests */}
        <section className="requests-section" id="requests">
          <div className="section-heading">
            <div>
              <h2>Recent Blood Requests</h2>
              <p>
                Showing requests created within the last 3 hours.
              </p>
            </div>

            <button
              className="create-request-button"
              onClick={() => navigate("/hospital-create-request")}
            >
              <Plus size={18} /> Create Request
            </button>
          </div>

          {loading ? (
            <p>Loading requests...</p>
          ) : recentRequests.length === 0 ? (
            <div className="empty-requests">
              <Droplet size={40} />
              <h3>No recent blood requests</h3>
              <p>
                Blood requests created within the last 3 hours
                will appear here.
              </p>
            </div>
          ) : (
            <div className="request-list">
              {[
                "pending",
                "accepted",
                "completed",
              ].map((statusGroup) => {
                const groupedRequests = recentRequests.filter(
                  (request) =>
                    getRequestStatus(request)?.toLowerCase() === statusGroup
                );

                if (groupedRequests.length === 0) return null;

                return (
                  <div
                    key={statusGroup}
                    className="dashboard-request-group"
                  >
                    <h3 className="dashboard-request-group-title">
                      {statusGroup === "pending"
                        ? "Pending Requests"
                        : statusGroup === "accepted"
                        ? "Accepted Requests"
                        : "Completed Requests"}

                      <span>{groupedRequests.length}</span>
                    </h3>

                    {groupedRequests.map((request) => {
                      const status = getRequestStatus(request);
                      const donated =
                        donatedUnits[request.id] || 0;

                      return (
                        <div
                          className="request-card"
                          key={request.id}
                        >
                          <div>
                            <h3>{request.patient_name}</h3>

                            <p>
                              Blood Group: {request.blood_group}
                            </p>

                            <p>
                              Units Required: {request.units_required}
                            </p>

                            <p>
                              Verified Units: {donated}
                            </p>

                            <p>
                              Urgency: {request.urgency}
                            </p>
                          </div>

                          <span
                            className={`request-status ${status}`}
                          >
                            {status.toUpperCase()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick actions */}
        <section className="requests-section hospital-quick-actions">
          <h2>Quick Actions</h2>

          <div className="hospital-action-buttons">
            <button
              onClick={() => navigate("/hospital-create-request")}
            >
              <Plus size={18} /> Create Blood Request
            </button>

            <button
              onClick={() => navigate("/hospital-emergency-requests")}
            >
              <AlertTriangle size={18} /> Emergency Requests
            </button>

            <button
              onClick={() => navigate("/hospital-profile")}
            >
              <UserCircle size={18} /> View Hospital Profile
            </button>
          </div>
        </section>

      </main>

      {/* HealthBridge AI Hospital Assistant */}
      <HealthBridgeChatbot role="hospital" />

    </div>
  );
}
