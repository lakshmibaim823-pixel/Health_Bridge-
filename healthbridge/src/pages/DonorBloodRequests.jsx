
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Droplet,
  MapPin,
  Calendar,
  Clock,
  RefreshCw,
  CheckCircle,
  Users,
  ShieldAlert,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./DonorBloodRequests.css";

function addFourMonths(dateValue) {
  if (!dateValue) return null;

  const [year, month, day] = dateValue.split("-").map(Number);

  if (!year || !month || !day) return null;

  // Calculate the target month and year.
  const target = new Date(year, month - 1 + 4, 1);

  // Handle month-end dates safely (for example, October 31).
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0
  ).getDate();

  const targetDay = Math.min(day, lastDay);

  target.setDate(targetDay);

  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

function getTodayDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateValue) {
  if (!dateValue) return "Not available";

  const date = new Date(`${dateValue}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function DonorBloodRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [myResponses, setMyResponses] = useState([]);
  const [donorId, setDonorId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [respondingId, setRespondingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [lastDonationDate, setLastDonationDate] = useState(null);
  const [nextEligibleDate, setNextEligibleDate] = useState(null);
  const [isEligible, setIsEligible] = useState(true);

  useEffect(() => {
    loadRequests();
  }, []);

  async function loadRequests() {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData?.user) {
        navigate("/donor-login");
        return;
      }

      // Fetch donor details.
      const { data: donor, error: donorError } =
        await supabase
          .from("donors")
          .select("id, blood_group")
          .eq("user_id", authData.user.id)
          .single();

      if (donorError) throw donorError;

      setDonorId(donor.id);

      // Find the latest hospital-verified donation.
      const { data: donation, error: donationError } =
        await supabase
          .from("donations")
          .select("id, donation_date, verification_state")
          .eq("donor_id", donor.id)
          .eq("verification_state", "verified")
          .not("donation_date", "is", null)
          .order("donation_date", { ascending: false })
          .limit(1)
          .maybeSingle();

      if (donationError) throw donationError;

      let eligible = true;
      let nextDate = null;
      let lastDate = null;

      if (donation?.donation_date) {
        lastDate = donation.donation_date;
        nextDate = addFourMonths(lastDate);

        if (nextDate) {
          eligible = getTodayDate() >= nextDate;
        }
      }

      setLastDonationDate(lastDate);
      setNextEligibleDate(nextDate);
      setIsEligible(eligible);

      // Fetch matching pending blood requests.
      const { data: requestData, error: requestError } =
        await supabase
          .from("blood_requests")
          .select("*")
          .eq("blood_group", donor.blood_group)
          .eq("status", "pending")
          .order("created_at", { ascending: false });

      if (requestError) throw requestError;

      // Fetch the donor's existing responses.
      const { data: responseData, error: responseError } =
        await supabase
          .from("donor_responses")
          .select("id, request_id, response_status, journey_status")
          .eq("donor_id", donor.id);

      if (responseError) throw responseError;

      setRequests(requestData || []);
      setMyResponses(responseData || []);

    } catch (err) {
      console.error("Donor blood requests error:", err);
      setError(err.message || "Unable to load blood requests.");
    } finally {
      setLoading(false);
    }
  }

  async function respondToRequest(requestId) {
    if (!donorId) {
      setError("Donor profile not loaded. Please refresh.");
      return;
    }

    setError("");
    setSuccess("");

    // Check the four-month donation restriction.
    if (!isEligible) {
      setError(
        `You have already donated blood. You can donate again on ${formatDate(nextEligibleDate)}.`
      );
      return;
    }

    const existing = myResponses.find(
      (item) => item.request_id === requestId
    );

    if (existing) {
      setError("You have already responded to this request.");
      return;
    }

    try {
      setRespondingId(requestId);

      // Recheck the latest verified donation before responding.
      const { data: latestDonation, error: donationError } =
        await supabase
          .from("donations")
          .select("donation_date")
          .eq("donor_id", donorId)
          .eq("verification_state", "verified")
          .not("donation_date", "is", null)
          .order("donation_date", { ascending: false })
          .limit(1)
          .maybeSingle();

      if (donationError) throw donationError;

      if (latestDonation?.donation_date) {
        const eligibleDate = addFourMonths(
          latestDonation.donation_date
        );

        if (eligibleDate && getTodayDate() < eligibleDate) {
          setLastDonationDate(latestDonation.donation_date);
          setNextEligibleDate(eligibleDate);
          setIsEligible(false);

          setError(
            `You are currently in the four-month waiting period. You can respond to blood requests again on ${formatDate(eligibleDate)}.`
          );

          return;
        }
      }

      const { error: insertError } = await supabase
        .from("donor_responses")
        .insert({
          request_id: requestId,
          donor_id: donorId,
          response_status: "pending",
          journey_status: "not_started",
          responded_at: new Date().toISOString(),
        });

      if (insertError) throw insertError;

      setSuccess(
        "Your response was sent successfully to the hospital."
      );

      await loadRequests();

    } catch (err) {
      console.error("Donor response error:", err);
      setError(err.message || "Unable to send your response.");
    } finally {
      setRespondingId(null);
    }
  }

  return (
    <div className="donor-blood-page">
      <div className="donor-blood-container">

        <button
          className="donor-blood-back"
          onClick={() => navigate("/donor-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Overview
        </button>

        <header className="donor-blood-header">
          <div>
            <h1>
              <Droplet size={29} />
              Blood Requests
            </h1>

            <p>
              Find blood requests matching your blood group.
            </p>
          </div>

          <button
            className="donor-blood-refresh"
            onClick={loadRequests}
            disabled={loading}
            title="Refresh requests"
          >
            <RefreshCw size={19} />
          </button>
        </header>

        {error && (
          <div className="donor-blood-error">
            {error}
          </div>
        )}

        {success && (
          <div className="donor-blood-success">
            <CheckCircle size={18} />
            {success}
          </div>
        )}

        {/* Four-month donation eligibility information */}
        {!loading && !isEligible && (
          <div
            className="donor-blood-error"
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "12px",
              padding: "18px",
              marginBottom: "20px",
            }}
          >
            <ShieldAlert size={25} />

            <div>
              <strong>Donation Waiting Period</strong>

              <p>
                Your previous blood donation was verified on{" "}
                {formatDate(lastDonationDate)}.
              </p>

              <p>
                You cannot accept another blood request during
                the four-month waiting period.
              </p>

              <strong>
                Next eligible date: {formatDate(nextEligibleDate)}
              </strong>
            </div>
          </div>
        )}

        {loading ? (
          <div className="donor-blood-empty">
            Loading matching blood requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="donor-blood-empty">
            <Droplet size={45} />
            <h2>No Matching Requests</h2>
            <p>
              There are currently no pending blood requests
              matching your blood group.
            </p>
          </div>
        ) : (
          <div className="donor-blood-list">

            {requests.map((request) => {
              const myResponse = myResponses.find(
                (item) => item.request_id === request.id
              );

              return (
                <article
                  className="donor-blood-card"
                  key={request.id}
                >

                  <div className="donor-blood-card-top">
                    <div>
                      <span className="donor-blood-group">
                        {request.blood_group}
                      </span>

                      <h2>
                        {request.hospital_name || "Hospital"}
                      </h2>

                      <p>
                        Patient: {request.patient_name}
                      </p>
                    </div>

                    <span
                      className={`donor-blood-urgency ${
                        (request.urgency || "normal").toLowerCase()
                      }`}
                    >
                      {(request.urgency || "normal").toUpperCase()}
                    </span>
                  </div>

                  <div className="donor-blood-details">

                    <div>
                      <Droplet size={18} />
                      <span>Blood Group</span>
                      <strong>{request.blood_group}</strong>
                    </div>

                    <div>
                      <Users size={18} />
                      <span>Units Required</span>
                      <strong>{request.units_required}</strong>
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
                        {request.from_time || "--"} - {request.to_time || "--"}
                      </strong>
                    </div>

                    <div className="donor-blood-location">
                      <MapPin size={18} />
                      <span>Location</span>
                      <strong>
                        {request.city || ""}
                        {request.hospital_address
                          ? `, ${request.hospital_address}`
                          : request.address
                            ? `, ${request.address}`
                            : ""}
                      </strong>
                    </div>

                  </div>

                  {myResponse ? (
                    <div className="donor-blood-already-responded">
                      <CheckCircle size={19} />

                      <div>
                        <strong>Response Submitted</strong>

                        <p>
                          Status: {myResponse.response_status}
                        </p>

                        <p>
                          Journey:{" "}
                          {(myResponse.journey_status || "not_started")
                            .replaceAll("_", " ")}
                        </p>
                      </div>
                    </div>
                  ) : !isEligible ? (
                    <button
                      className="donor-blood-respond"
                      disabled
                      title="You are in the four-month waiting period"
                    >
                      Available again on {formatDate(nextEligibleDate)}
                    </button>
                  ) : (
                    <button
                      className="donor-blood-respond"
                      disabled={respondingId === request.id}
                      onClick={() => respondToRequest(request.id)}
                    >
                      {respondingId === request.id
                        ? "Sending Response..."
                        : "Respond to Request"}
                    </button>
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
