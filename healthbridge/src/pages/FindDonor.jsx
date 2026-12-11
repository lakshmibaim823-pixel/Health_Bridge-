import { useMemo, useState } from "react";
import {
  Search, MapPin, Droplet, Phone, Heart,
  CheckCircle, X, SlidersHorizontal
} from "lucide-react";
import "../App.css";

const sampleDonors = [
  {
    id: 1,
    name: "Ravi Kumar",
    blood: "O+",
    distance: 2.4,
    location: "Rajajinagar",
    phone: "9000000001",
    available: true,
    initials: "RK"
  },
  {
    id: 2,
    name: "Priya Sharma",
    blood: "O+",
    distance: 4.1,
    location: "Malleshwaram",
    phone: "9000000002",
    available: true,
    initials: "PS"
  },
  {
    id: 3,
    name: "Manoj S",
    blood: "B+",
    distance: 5.6,
    location: "Vijayanagar",
    phone: "9000000003",
    available: true,
    initials: "MS"
  },
  {
    id: 4,
    name: "Ananya Rao",
    blood: "A+",
    distance: 3.2,
    location: "Basavanagudi",
    phone: "9000000004",
    available: true,
    initials: "AR"
  },
  {
    id: 5,
    name: "Kiran Kumar",
    blood: "AB+",
    distance: 7.5,
    location: "Jayanagar",
    phone: "9000000005",
    available: true,
    initials: "KK"
  },
  {
    id: 6,
    name: "Sneha R",
    blood: "O-",
    distance: 8.2,
    location: "Vijayanagar",
    phone: "9000000006",
    available: false,
    initials: "SR"
  },
  {
    id: 7,
    name: "Arjun M",
    blood: "B-",
    distance: 6.3,
    location: "Rajajinagar",
    phone: "9000000007",
    available: true,
    initials: "AM"
  },
  {
    id: 8,
    name: "Divya N",
    blood: "A-",
    distance: 9.1,
    location: "Malleshwaram",
    phone: "9000000008",
    available: true,
    initials: "DN"
  }
];

const bloodGroups = [
  "All Groups", "A+", "A-", "B+", "B-",
  "AB+", "AB-", "O+", "O-"
];

function FindDonor() {
  const [bloodGroup, setBloodGroup] = useState("All Groups");
  const [location, setLocation] = useState("");
  const [distance, setDistance] = useState(10);
  const [availableOnly, setAvailableOnly] = useState(true);
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [success, setSuccess] = useState("");

  const filteredDonors = useMemo(() => {
    return sampleDonors.filter((donor) => {
      const bloodMatch =
        bloodGroup === "All Groups" ||
        donor.blood === bloodGroup;

      const locationMatch =
        donor.location.toLowerCase().includes(location.toLowerCase());

      const distanceMatch = donor.distance <= distance;

      const availabilityMatch =
        !availableOnly || donor.available;

      return bloodMatch && locationMatch &&
        distanceMatch && availabilityMatch;
    });
  }, [bloodGroup, location, distance, availableOnly]);

  const sendRequest = () => {
    setSuccess(
      `Your demo request for ${selectedDonor.name} has been prepared.`
    );
    setSelectedDonor(null);
  };

  return (
    <div className="donor-page">

      <div className="donor-heading">
        <div>
          <span className="donor-tag">SAVE LIVES TOGETHER</span>
          <h1>Find Blood Donors</h1>
          <p>Connect with blood donors near your location.</p>
        </div>

        <div className="donor-heading-icon">
          <Heart size={38} />
        </div>
      </div>

      {/* Search filters */}
      <section className="donor-filter-card">
        <h2>
          <SlidersHorizontal size={20} />
          Search Donors
        </h2>

        <div className="donor-filter-grid">

          <div className="donor-field">
            <label>Blood Group</label>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
            >
              {bloodGroups.map((group) => (
                <option key={group}>{group}</option>
              ))}
            </select>
          </div>

          <div className="donor-field">
            <label>Location</label>
            <div className="location-input">
              <MapPin size={18} />
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter area name"
              />
            </div>
          </div>

          <div className="donor-field">
            <label>Search Distance: {distance} km</label>
            <input
              type="range"
              min="1"
              max="20"
              value={distance}
              onChange={(e) => setDistance(Number(e.target.value))}
              className="distance-slider"
            />
          </div>

        </div>

        <label className="availability-check">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />
          Show available donors only
        </label>

        <button
          className="donor-search-button"
          onClick={() => setSuccess("")}
        >
          <Search size={19} />
          Search Donors
        </button>
      </section>

      {/* Results */}
      <section className="donor-results">
        <div className="donor-results-heading">
          <div>
            <h2>Available Donors</h2>
            <p>{filteredDonors.length} matching sample donors found</p>
          </div>
          <span className="donor-count">
            {filteredDonors.length} Donors
          </span>
        </div>

        {success && (
          <div className="donor-success">
            <CheckCircle size={19} />
            {success}
            <button onClick={() => setSuccess("")}>
              <X size={17} />
            </button>
          </div>
        )}

        <div className="donor-list">
          {filteredDonors.length > 0 ? (
            filteredDonors.map((donor) => (
              <article className="donor-card" key={donor.id}>

                <div className="donor-avatar">
                  {donor.initials}
                </div>

                <div className="donor-details">
                  <h3>{donor.name}</h3>

                  <div className="donor-meta">
                    <span className="blood-label">
                      <Droplet size={14} />
                      {donor.blood}
                    </span>

                    <span>
                      <MapPin size={14} />
                      {donor.distance} km
                    </span>
                  </div>

                  <p className="donor-location">
                    {donor.location}
                  </p>

                  <span className={
                    donor.available
                      ? "donor-status available"
                      : "donor-status unavailable"
                  }>
                    <span className="status-dot"></span>
                    {donor.available ? "Available" : "Unavailable"}
                  </span>
                </div>

                <button
                  className="request-donor-button"
                  disabled={!donor.available}
                  onClick={() => setSelectedDonor(donor)}
                >
                  Request
                </button>

              </article>
            ))
          ) : (
            <div className="no-donors">
              <Droplet size={38} />
              <h3>No donors found</h3>
              <p>Try changing the blood group, location or distance.</p>
            </div>
          )}
        </div>
      </section>

      {/* Request confirmation */}
      {selectedDonor && (
        <div className="modal-overlay">
          <div className="emergency-modal">
            <button
              className="modal-close"
              onClick={() => setSelectedDonor(null)}
            >
              <X />
            </button>

            <div className="modal-icon">
              <Droplet size={30} />
            </div>

            <h2>Request Blood Donor</h2>

            <p>
              Do you want to prepare a demo blood donation
              request for <strong>{selectedDonor.name}</strong>?
            </p>

            <div className="request-summary">
              Blood Group: <strong>{selectedDonor.blood}</strong>
              <br />
              Location: <strong>{selectedDonor.location}</strong>
            </div>

            <button
              className="donor-search-button"
              onClick={sendRequest}
            >
              Confirm Demo Request
            </button>

            <button
              className="back-button"
              onClick={() => setSelectedDonor(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <p className="demo-notice">
        Demo only: donor records and requests are sample data.
        No real donor has been contacted.
      </p>

    </div>
  );
}

export default FindDonor;