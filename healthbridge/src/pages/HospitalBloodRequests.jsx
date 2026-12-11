
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Droplet,
  Plus,
  RefreshCw,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./HospitalBloodRequests.css";

export default function HospitalBloodRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [responseCounts, setResponseCounts] = useState({});
  const [donatedUnits, setDonatedUnits] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadRequests();
  }, []);

  async function loadRequests() {
    try {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData?.user) {
        navigate("/hospital-login");
        return;
      }

      const { data: hospital, error: hospitalError } =
        await supabase
          .from("hospitals")
          .select("id")
          .eq("user_id", authData.user.id)
          .maybeSingle();

      if (hospitalError) throw hospitalError;

      if (!hospital) {
        throw new Error("Hospital profile not found.");
      }

      // Fetch hospital blood requests.
      const { data: requestData, error: requestError } =
        await supabase
          .from("blood_requests")
          .select("*")
          .eq("hospital_id", hospital.id)
          .order("created_at", { ascending: false });

      if (requestError) throw requestError;

      const requestList = requestData || [];

      setRequests(requestList);

      const counts = {};
      const units = {};

      requestList.forEach((request) => {
        counts[request.id] = 0;
        units[request.id] = 0;
      });

      if (requestList.length > 0) {
        const requestIds = requestList.map(
          (request) => request.id
        );

        // Fetch donor response counts.
        const { data: responseData, error: responseError } =
          await supabase
            .from("donor_responses")
            .select("request_id")
            .in("request_id", requestIds);

        if (responseError) throw responseError;

        (responseData || []).forEach((response) => {
          counts[response.request_id] =
            (counts[response.request_id] || 0) + 1;
        });

        // Fetch verified donations.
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

      setResponseCounts(counts);
      setDonatedUnits(units);

    } catch (err) {
      console.error("Blood requests error:", err);
      setError(err.message || "Unable to load blood requests.");
    } finally {
      setLoading(false);
    }
  }

  // Check whether required blood units are fulfilled.
  function isCompleted(request) {
    const required = Number(request.units_required || 0);
    const donated = donatedUnits[request.id] || 0;

    return required > 0 && donated >= required;
  }

  // Determine the displayed status.
  function getStatus(request) {
    if (isCompleted(request)) {
      return "completed";
    }

    return String(request.status || "pending").toLowerCase();
  }

  // Open responses for the selected request only.
  function openResponses(requestId) {
    navigate(
      `/hospital-responses?request=${encodeURIComponent(requestId)}`
    );
  }

  // Group requests by status.
  // Newest requests remain first within each section.
  const pendingRequests = requests.filter(
    (request) => getStatus(request) === "pending"
  );

  const acceptedRequests = requests.filter(
    (request) => getStatus(request) === "accepted"
  );

  const completedRequests = requests.filter(
    (request) => getStatus(request) === "completed"
  );

  const otherRequests = requests.filter((request) => {
    const status = getStatus(request);

    return !["pending", "accepted", "completed"].includes(status);
  });

  // Render an individual request card.
  function renderRequestCard(request) {
    const completed = isCompleted(request);
    const status = getStatus(request);

    const requiredUnits = Number(
      request.units_required || 0
    );

    const verifiedUnits =
      donatedUnits[request.id] || 0;

    const progress =
      requiredUnits > 0
        ? Math.min(
            100,
            (verifiedUnits / requiredUnits) * 100
          )
        : 0;

    return (
      <div
        className="blood-request-card"
        key={request.id}
      >

        {/* Patient information and status */}
        <div className="blood-request-top">
          <div>
            <span className="blood-group-label">
              {request.blood_group}
            </span>

            <h3>{request.patient_name}</h3>
          </div>

          <span className={`blood-status ${status}`}>
            {status.toUpperCase()}
          </span>
        </div>

        {/* Request details */}
        <div className="blood-request-details">

          <div>
            <Droplet size={18} />
            <span>Units Required</span>
            <strong>{requiredUnits}</strong>
          </div>

          <div className="blood-urgency-detail">
            <span>Urgency Level</span>

            <strong
              className={`blood-urgency-badge ${
                (request.urgency || "normal").toLowerCase()
              }`}
            >
              {(request.urgency || "normal").toUpperCase()}
            </strong>
          </div>

          <div>
            <Calendar size={18} />
            <span>Required Date</span>
            <strong>
              {request.required_date || "Not specified"}
            </strong>
          </div>

          <div>
            <Clock size={18} />
            <span>Required Time</span>
            <strong>
              {request.from_time || "--"} -{" "}
              {request.to_time || "--"}
            </strong>
          </div>

          <div>
            <MapPin size={18} />
            <span>Location</span>
            <strong>
              {request.hospital_address ||
                request.city ||
                "Not specified"}
            </strong>
          </div>

        </div>

        {/* Donation progress */}
        <div className="blood-verified-progress">
          <div className="blood-verified-heading">
            <strong>Donation Progress</strong>

            <strong className="verified-value">
              {verifiedUnits} / {requiredUnits} units
            </strong>
          </div>

          <div className="blood-progress-track">
            <div
              className="blood-progress-fill"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        </div>

        {/* Donor response count */}
        <div className="blood-response-count">
          <Users size={18} />

          {responseCounts[request.id] || 0} donor response(s)
        </div>

        {/* Completed message */}
        {completed && (
          <div className="blood-completion-message">
            <CheckCircle size={19} />
            Blood requirement successfully fulfilled!
          </div>
        )}

        {/* View responses */}
        <button
          className="blood-view-button"
          onClick={() => openResponses(request.id)}
        >
          View Donor Responses
        </button>

      </div>
    );
  }

  // Render a status section only when it contains requests.
  function renderSection(title, sectionRequests, sectionClass) {
    if (sectionRequests.length === 0) {
      return null;
    }

    return (
      <section
        className={`blood-request-section ${sectionClass}`}
        key={sectionClass}
      >
        <div className="blood-section-heading">
          <h2>{title}</h2>
          <span>{sectionRequests.length}</span>
        </div>

        {sectionRequests.map((request) =>
          renderRequestCard(request)
        )}
      </section>
    );
  }

  return (
    <div className="hospital-blood-page">
      <div className="hospital-blood-container">

        {/* Back button */}
        <button
          className="blood-back-button"
          onClick={() => navigate("/hospital-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        {/* Page header */}
        <div className="blood-page-header">
          <div className="blood-heading">
            <div className="blood-heading-icon">
              <Droplet size={30} />
            </div>

            <div>
              <h1>Blood Requests</h1>
              <p>
                View and manage all your hospital blood requests.
              </p>
            </div>
          </div>

          <button
            className="blood-refresh-button"
            onClick={loadRequests}
            disabled={loading}
            title="Refresh requests"
          >
            <RefreshCw size={19} />
          </button>
        </div>

        {/* Total requests */}
        <div className="blood-summary">
          <div>
            <span>Total Blood Requests</span>
            <h2>{requests.length}</h2>
          </div>

          <Droplet size={36} />
        </div>

        {/* List heading */}
        <div className="blood-list-heading">
          <div>
            <h2>All Blood Requests</h2>
            <p>
              Your recently created blood requirements.
            </p>
          </div>

          <button
            className="blood-create-button"
            onClick={() => navigate("/hospital-create-request")}
          >
            <Plus size={18} />
            Create Request
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="blood-error">
            {error}
          </div>
        )}

        {/* Request sections */}
        {loading ? (
          <div className="blood-empty">
            Loading blood requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="blood-empty">
            <Droplet size={42} />
            <h3>No blood requests yet</h3>
            <p>
              Your hospital's blood requests will appear here.
            </p>

            <button
              className="blood-create-button"
              onClick={() => navigate("/hospital-create-request")}
            >
              <Plus size={18} />
              Create Your First Request
            </button>
          </div>
        ) : (
          <div className="blood-request-list">

            {renderSection(
              "Pending Requests",
              pendingRequests,
              "pending-section"
            )}

            {renderSection(
              "Accepted Requests",
              acceptedRequests,
              "accepted-section"
            )}

            {renderSection(
              "Completed Requests",
              completedRequests,
              "completed-section"
            )}

            {renderSection(
              "Other Requests",
              otherRequests,
              "other-section"
            )}

          </div>
        )}

      </div>
    </div>
  );
}
