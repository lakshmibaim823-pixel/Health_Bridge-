
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AlertTriangle,
  Droplet,
  Plus,
  RefreshCw,
  Calendar,
  Clock,
  MapPin,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./HospitalEmergencyRequests.css";

export default function HospitalEmergencyRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadEmergencyRequests();
  }, []);

  async function loadEmergencyRequests() {
    try {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        navigate("/hospital-login");
        return;
      }

      const { data: hospital, error: hospitalError } = await supabase
        .from("hospitals")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (hospitalError) throw hospitalError;

      if (!hospital) {
        throw new Error("Hospital profile not found.");
      }

      const { data, error: requestError } = await supabase
        .from("blood_requests")
        .select("*")
        .eq("hospital_id", hospital.id)
        .eq("urgency", "critical")
        .order("created_at", { ascending: false });

      if (requestError) throw requestError;

      setRequests(data || []);
    } catch (err) {
      console.error("Emergency requests error:", err);
      setError(err.message || "Unable to load emergency requests.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="hospital-emergency-page">
      <div className="hospital-emergency-container">

        <button
          className="emergency-back-button"
          onClick={() => navigate("/hospital-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="emergency-page-header">
          <div className="emergency-heading">
            <div className="emergency-heading-icon">
              <AlertTriangle size={30} />
            </div>

            <div>
              <h1>Emergency Blood Requests</h1>
              <p>Manage your critical blood requirements.</p>
            </div>
          </div>

          <button
            className="emergency-refresh-button"
            onClick={loadEmergencyRequests}
            title="Refresh"
          >
            <RefreshCw size={19} />
          </button>
        </div>

        <div className="emergency-summary">
          <div>
            <span>Total Emergency Requests</span>
            <h2>{requests.length}</h2>
          </div>

          <AlertTriangle size={35} />
        </div>

        <div className="emergency-list-heading">
          <div>
            <h2>Critical Requests</h2>
            <p>Blood requests marked as critical.</p>
          </div>

          <button
            className="emergency-create-button"
            onClick={() => navigate("/hospital-create-request")}
          >
            <Plus size={18} />
            Create Request
          </button>
        </div>

        {error && (
          <div className="emergency-error">{error}</div>
        )}

        {loading ? (
          <div className="emergency-empty">
            Loading emergency requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="emergency-empty">
            <Droplet size={42} />
            <h3>No emergency requests yet</h3>
            <p>
              Your critical blood requests will appear here.
            </p>

            <button
              className="emergency-create-button"
              onClick={() => navigate("/hospital-create-request")}
            >
              <Plus size={18} />
              Create Emergency Request
            </button>
          </div>
        ) : (
          <div className="emergency-request-list">
            {requests.map((request) => (
              <div className="emergency-request-card" key={request.id}>
                <div className="emergency-request-top">
                  <div>
                    <span className="critical-label">
                      <AlertTriangle size={14} />
                      CRITICAL
                    </span>
                    <h3>{request.patient_name}</h3>
                  </div>

                  <span className={`emergency-status ${request.status}`}>
                    {request.status || "Pending"}
                  </span>
                </div>

                <div className="emergency-request-details">
                  <div>
                    <Droplet size={18} />
                    <span>Blood Group</span>
                    <strong>{request.blood_group}</strong>
                  </div>

                  <div>
                    <Plus size={18} />
                    <span>Units Required</span>
                    <strong>{request.units_required}</strong>
                  </div>

                  <div>
                    <Calendar size={18} />
                    <span>Required Date</span>
                    <strong>{request.required_date || "Not specified"}</strong>
                  </div>

                  <div>
                    <Clock size={18} />
                    <span>Required Time</span>
                    <strong>
                      {request.from_time || "--"} - {request.to_time || "--"}
                    </strong>
                  </div>

                  <div>
                    <MapPin size={18} />
                    <span>Location</span>
                    <strong>
                      {request.hospital_address || request.city || "Not specified"}
                    </strong>
                  </div>
                </div>

                <button
  className="emergency-view-button"
  onClick={() =>
    navigate(
      `/hospital-responses?request=${encodeURIComponent(request.id)}`
    )
  }
>
  View Donor Responses
</button>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
