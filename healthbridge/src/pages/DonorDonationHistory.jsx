
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Droplet,
  Calendar,
  Hospital,
  CheckCircle,
  RefreshCw,
  ClipboardList,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./DonorDonationHistory.css";

export default function DonorDonationHistory() {
  const navigate = useNavigate();

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDonationHistory();
  }, []);

  async function loadDonationHistory() {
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

      // Get the logged-in donor's database ID.
      const { data: donor, error: donorError } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", authData.user.id)
        .single();

      if (donorError) throw donorError;

      // Fetch only this donor's donation records.
      const { data: records, error: donationError } = await supabase
        .from("donations")
        .select(`
          id,
          request_id,
          donor_id,
          hospital_id,
          donation_date,
          units_donated,
          verification_state,
          notes
        `)
        .eq("donor_id", donor.id)
        .order("donation_date", { ascending: false });

      if (donationError) throw donationError;

      const hospitalIds = [
        ...new Set((records || []).map((item) => item.hospital_id)),
      ];

      let hospitalMap = {};

      if (hospitalIds.length > 0) {
        const { data: hospitals, error: hospitalError } = await supabase
          .from("hospitals")
          .select("id, hospital_name, city")
          .in("id", hospitalIds);

        if (hospitalError) throw hospitalError;

        hospitalMap = Object.fromEntries(
          (hospitals || []).map((hospital) => [
            hospital.id,
            hospital,
          ])
        );
      }

      const finalRecords = (records || []).map((record) => ({
        ...record,
        hospital: hospitalMap[record.hospital_id] || null,
      }));

      setDonations(finalRecords);
    } catch (err) {
      console.error("Donation history error:", err);
      setError(err.message || "Unable to load donation history.");
    } finally {
      setLoading(false);
    }
  }

  const verifiedDonations = donations.filter(
    (item) =>
      String(item.verification_state).toLowerCase() === "verified"
  );

  const totalUnits = verifiedDonations.reduce(
    (total, item) => total + Number(item.units_donated || 0),
    0
  );

  return (
    <div className="donation-history-page">
      <div className="donation-history-container">
        <button
          className="history-back-button"
          onClick={() => navigate("/donor-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="history-heading">
          <div className="history-heading-icon">
            <Droplet size={28} />
          </div>

          <div>
            <h1>My Donation History</h1>
            <p>View your verified blood donation records.</p>
          </div>

          <button
            className="history-refresh-button"
            onClick={loadDonationHistory}
            disabled={loading}
            title="Refresh donation history"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {error && <p className="history-error">{error}</p>}

        <div className="history-summary">
          <div className="history-summary-card">
            <Droplet size={25} />
            <div>
              <h2>{verifiedDonations.length}</h2>
              <p>Verified Donations</p>
            </div>
          </div>

          <div className="history-summary-card">
            <ClipboardList size={25} />
            <div>
              <h2>{totalUnits}</h2>
              <p>Total Units Donated</p>
            </div>
          </div>
        </div>

        <div className="history-section">
          <h2>Donation Records</h2>

          {loading ? (
            <p className="history-message">Loading your donation history...</p>
          ) : donations.length === 0 ? (
            <div className="history-empty">
              <Droplet size={45} />
              <h3>No Donation Records Yet</h3>
              <p>
                Your donation history will appear here after a hospital
                confirms your blood donation.
              </p>
            </div>
          ) : (
            <div className="history-record-list">
              {donations.map((donation) => {
                const verified =
                  String(donation.verification_state).toLowerCase() ===
                  "verified";

                return (
                  <div className="history-record-card" key={donation.id}>
                    <div className="history-record-top">
                      <div className="history-blood-icon">
                        <Droplet size={24} />
                      </div>

                      <div className="history-record-title">
                        <h3>
                          {donation.hospital?.hospital_name ||
                            "Hospital"}
                        </h3>

                        <p>
                          <Hospital size={15} />
                          {donation.hospital?.city || "Location unavailable"}
                        </p>
                      </div>

                      <span
                        className={`history-status ${
                          verified ? "verified" : "pending"
                        }`}
                      >
                        {verified ? (
                          <CheckCircle size={15} />
                        ) : null}
                        {donation.verification_state || "Pending"}
                      </span>
                    </div>

                    <div className="history-record-details">
                      <p>
                        <Calendar size={17} />
                        <strong>Donation Date:</strong>{" "}
                        {donation.donation_date
                          ? new Date(
                              `${donation.donation_date}T00:00:00`
                            ).toLocaleDateString()
                          : "Not available"}
                      </p>

                      <p>
                        <Droplet size={17} />
                        <strong>Units Donated:</strong>{" "}
                        {donation.units_donated}
                      </p>

                      {donation.notes && (
                        <p>
                          <strong>Notes:</strong> {donation.notes}
                        </p>
                      )}
                    </div>

                    {verified && (
                      <div className="history-verified-message">
                        <CheckCircle size={17} />
                        Your donation has been verified by the hospital.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
