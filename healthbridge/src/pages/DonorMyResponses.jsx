
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Droplet,
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  Clock3,
  Navigation,
  Play,
  Hospital,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./DonorMyResponses.css";

export default function DonorMyResponses() {
  const navigate = useNavigate();

  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadResponses();
  }, []);

  async function loadResponses(showLoader = true) {
    try {
      if (showLoader) setLoading(true);

      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData?.user) {
        navigate("/donor-login");
        return;
      }

      const { data: donor, error: donorError } =
        await supabase
          .from("donors")
          .select("id")
          .eq("user_id", authData.user.id)
          .single();

      if (donorError) throw donorError;

      const { data: responseData, error: responseError } =
        await supabase
          .from("donor_responses")
          .select("*")
          .eq("donor_id", donor.id)
          .order("responded_at", { ascending: false });

      if (responseError) throw responseError;

      if (!responseData || responseData.length === 0) {
        setResponses([]);
        return;
      }

      const requestIds = [
        ...new Set(responseData.map((item) => item.request_id)),
      ];

      const { data: requestData, error: requestError } =
        await supabase
          .from("blood_requests")
          .select("*")
          .in("id", requestIds);

      if (requestError) throw requestError;

      const requestMap = {};

      (requestData || []).forEach((request) => {
        requestMap[request.id] = request;
      });

      const combined = responseData.map((response) => ({
        ...response,
        request: requestMap[response.request_id] || null,
      }));

      setResponses(combined);
    } catch (err) {
      console.error("Donor responses error:", err);
      setError(err.message || "Unable to load your responses.");
    } finally {
      if (showLoader) setLoading(false);
    }
  }

  // Start the journey after the hospital accepts the response.
  async function startJourney(response) {
    if (response.response_status !== "accepted") {
      setError("The hospital must accept your response first.");
      return;
    }

    const currentStatus = response.journey_status || "not_started";

    if (currentStatus !== "not_started") {
      setError("Your journey has already been started or completed.");
      return;
    }

    if (
      response.request?.latitude == null ||
      response.request?.longitude == null
    ) {
      setError(
        "Hospital location coordinates are missing. Please contact the hospital."
      );
      return;
    }

    const confirmed = window.confirm(
      "Are you ready to start your journey towards the hospital?"
    );

    if (!confirmed) return;

    try {
      setStartingId(response.id);
      setError("");
      setSuccess("");

      const { data, error: updateError } = await supabase
        .from("donor_responses")
        .update({
          journey_status: "travelling",
        })
        .eq("id", response.id)
        .eq("donor_id", response.donor_id)
        .eq("response_status", "accepted")
        .select("id, journey_status")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error(
          "Unable to start your journey. Please refresh and check your response status."
        );
      }

      setResponses((previous) =>
        previous.map((item) =>
          item.id === response.id
            ? { ...item, journey_status: "travelling" }
            : item
        )
      );

      setSuccess("Your journey has started. Opening live tracking...");

      navigate(`/donor-live-tracking?response=${response.id}`);
    } catch (err) {
      console.error("Start journey error:", err);
      setError(err.message || "Unable to start your journey.");
    } finally {
      setStartingId(null);
    }
  }

  function getStatusClass(status) {
    return (status || "pending").toLowerCase();
  }

  function getJourneyLabel(status) {
    return (status || "not_started").replaceAll("_", " ");
  }

  return (
    <div className="donor-responses-page">
      <div className="donor-responses-container">

        <button
          className="donor-responses-back"
          onClick={() => navigate("/donor-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <header className="donor-responses-header">
          <div>
            <h1>My Responses</h1>
            <p>
              View and track all the blood requests you responded to.
            </p>
          </div>

          <button
            className="donor-responses-refresh"
            onClick={() => loadResponses()}
            disabled={loading}
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="donor-responses-error">
            {error}
          </div>
        )}

        {success && (
          <div className="donor-responses-success">
            {success}
          </div>
        )}

        {loading ? (
          <div className="donor-responses-empty">
            Loading your responses...
          </div>
        ) : responses.length === 0 ? (
          <div className="donor-responses-empty">
            <Droplet size={45} />
            <h2>No Responses Yet</h2>
            <p>
              You have not responded to any blood requests.
              Visit Blood Requests to find matching requests.
            </p>

            <button
              onClick={() => navigate("/donor-blood-requests")}
            >
              View Blood Requests
            </button>
          </div>
        ) : (
          <div className="donor-responses-list">
            {responses.map((response) => {
              const request = response.request;
              const journeyStatus =
                response.journey_status || "not_started";

              const isAccepted =
                response.response_status?.toLowerCase() === "accepted";

              return (
                <article
                  className="donor-response-item"
                  key={response.id}
                >
                  <div className="donor-response-top">
                    <div>
                      <span className="donor-response-blood">
                        {request?.blood_group ||
                          "Blood group unavailable"}
                      </span>

                      <h2>
                        {request?.patient_name || "Patient"}
                      </h2>

                      <p>
                        {request?.hospital_name || "Hospital"}
                      </p>
                    </div>

                    <span
                      className={`donor-response-status ${getStatusClass(
                        response.response_status
                      )}`}
                    >
                      {response.response_status || "Pending"}
                    </span>
                  </div>

                  <div className="donor-response-details">
                    <div>
                      <Droplet size={18} />
                      <span>Units Required</span>
                      <strong>
                        {request?.units_required ?? "Not specified"}
                      </strong>
                    </div>

                    <div>
                      <Calendar size={18} />
                      <span>Required Date</span>
                      <strong>
                        {request?.required_date || "Not specified"}
                      </strong>
                    </div>

                    <div>
                      <Clock size={18} />
                      <span>Required Time</span>
                      <strong>
                        {request?.from_time || "--"} -{" "}
                        {request?.to_time || "--"}
                      </strong>
                    </div>

                    <div>
                      <MapPin size={18} />
                      <span>Location</span>
                      <strong>
                        {request?.hospital_address ||
                          request?.city ||
                          "Not specified"}
                      </strong>
                    </div>
                  </div>

                  {/* Donation journey status */}
                  <div className="donor-response-journey">
                    {journeyStatus === "completed" ? (
                      <CheckCircle size={20} />
                    ) : journeyStatus === "reached_hospital" ? (
                      <Hospital size={20} />
                    ) : response.response_status === "rejected" ? (
                      <XCircle size={20} />
                    ) : journeyStatus === "travelling" ? (
                      <Navigation size={20} />
                    ) : (
                      <Clock3 size={20} />
                    )}

                    <div>
                      <strong>Donation Journey</strong>
                      <p>{getJourneyLabel(journeyStatus)}</p>
                    </div>
                  </div>

                  {/* Start Journey button */}
                  {isAccepted &&
                    journeyStatus === "not_started" && (
                      <button
                        type="button"
                        className="donor-response-track donor-start-journey"
                        onClick={() => startJourney(response)}
                        disabled={startingId === response.id}
                      >
                        <Play size={18} />

                        {startingId === response.id
                          ? "Starting Journey..."
                          : "Start Journey"}
                      </button>
                    )}

                  {/* Track journey after it has started */}
                  {isAccepted &&
                    journeyStatus === "travelling" && (
                      <button
                        type="button"
                        className="donor-response-track"
                        onClick={() =>
                          navigate(
                            `/donor-live-tracking?response=${response.id}`
                          )
                        }
                      >
                        <Navigation size={18} />
                        Track My Donation
                      </button>
                    )}

                  {/* Donor reached hospital */}
                  {journeyStatus === "reached_hospital" && (
                    <div className="donor-response-arrived">
                      <CheckCircle size={20} />
                      <div>
                        <strong>Hospital Reached Successfully</strong>
                        <p>
                          Your arrival has been shared with the hospital.
                          Please wait for donation verification.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Donation completed */}
                  {journeyStatus === "completed" && (
                    <div className="donor-response-completed">
                      <CheckCircle size={19} />
                      Donation Successfully Completed
                    </div>
                  )}

                  {/* Rejected response */}
                  {response.response_status === "rejected" && (
                    <div className="donor-response-rejected">
                      <XCircle size={19} />
                      Your response was rejected by the hospital.
                    </div>
                  )}

                  {/* Pending response */}
                  {response.response_status === "pending" && (
                    <div className="donor-response-pending">
                      <Clock3 size={19} />
                      Waiting for hospital approval.
                    </div>
                  )}

                </article>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
