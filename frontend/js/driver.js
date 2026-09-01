// ---- Auth / Role guard ----
if (!getToken()) {
  alert("Please login first.");
  window.location.href = "login.html";
}

const user = getUser();

if (!user || user.role !== "driver") {
  alert("Only driver can access this page.");
  window.location.href = "login.html";
}

document.getElementById("welcomeText").innerText = `Welcome, ${user.name}`;

const registerCard = document.getElementById("registerCard");
const dashboardArea = document.getElementById("dashboardArea");
const pageMessage = document.getElementById("pageMessage");

let currentDriver = null;

// ---- Step 1: Check if driver profile already exists ----
async function loadDriverProfile() {
  try {
    const response = await fetch(`${API_BASE_URL}/drivers/profile`, {
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      registerCard.style.display = "block";
      dashboardArea.style.display = "none";
      return;
    }

    currentDriver = data.driver;
    registerCard.style.display = "none";
    dashboardArea.style.display = "block";

    renderDriverInfo(currentDriver);
    loadRideRequests();
    loadMyRides();

  } catch (error) {
    console.error(error);
    pageMessage.style.color = "red";
    pageMessage.innerText = "Unable to connect to server!";
  }
}

function renderDriverInfo(driver) {
  document.getElementById("licenseNumberText").innerText = driver.license_number || "-";
  document.getElementById("experienceText").innerText = driver.experience ?? "-";
  document.getElementById("ratingText").innerText = driver.rating ?? "New";

  const toggle = document.getElementById("availabilityToggle");
  const availabilityText = document.getElementById("availabilityText");

  const isAvailable = driver.availability === true || driver.availability === "true";
  toggle.checked = isAvailable;
  availabilityText.innerText = isAvailable ? "You are Online (Available)" : "You are Offline";
}

// ---- Step 2: Registration form submit ----
const driverRegisterForm = document.getElementById("driverRegisterForm");
const registerMessage = document.getElementById("registerMessage");

if (driverRegisterForm) {
  driverRegisterForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const licenseNumber = document.getElementById("licenseNumber").value.trim();
    const experience = Number(document.getElementById("experience").value);

    try {
      const response = await fetch(`${API_BASE_URL}/drivers/register`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ licenseNumber, experience }),
      });

      const data = await response.json();

      if (!data.success) {
        registerMessage.style.color = "red";
        registerMessage.innerText = data.message || "Registration failed!";
        return;
      }

      registerMessage.style.color = "lime";
      registerMessage.innerText = "Profile created! Loading dashboard...";

      setTimeout(loadDriverProfile, 800);

    } catch (error) {
      console.error(error);
      registerMessage.style.color = "red";
      registerMessage.innerText = "Unable to connect to server!";
    }
  });
}

// ---- Step 3: Availability toggle ----
const availabilityToggle = document.getElementById("availabilityToggle");
const availabilityMessage = document.getElementById("availabilityMessage");

if (availabilityToggle) {
  availabilityToggle.addEventListener("change", async () => {
    const newValue = availabilityToggle.checked;

    try {
      const response = await fetch(`${API_BASE_URL}/drivers/availability`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ availability: newValue }),
      });

      const data = await response.json();

      if (!data.success) {
        availabilityMessage.style.color = "red";
        availabilityMessage.innerText = data.message || "Unable to update status.";
        availabilityToggle.checked = !newValue;
        return;
      }

      document.getElementById("availabilityText").innerText =
        newValue ? "You are Online (Available)" : "You are Offline";

      availabilityMessage.style.color = "lime";
      availabilityMessage.innerText = "Status updated.";

      setTimeout(() => { availabilityMessage.innerText = ""; }, 1500);

    } catch (error) {
      console.error(error);
      availabilityMessage.style.color = "red";
      availabilityMessage.innerText = "Unable to connect to server!";
      availabilityToggle.checked = !newValue;
    }
  });
}

// ---- Step 4: Ride requests (unassigned bookings) ----
async function loadRideRequests() {
  const tbody = document.getElementById("requestsTableBody");

  try {
    const response = await fetch(`${API_BASE_URL}/bookings/requests`, {
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Unable to load ride requests.</td></tr>`;
      return;
    }

    const requests = data.rideRequests || [];

    if (requests.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No new ride requests right now.</td></tr>`;
      return;
    }

    tbody.innerHTML = requests.map(r => `
      <tr>
        <td>${r.id}</td>
        <td>${r.pickup_location}</td>
        <td>${r.drop_location}</td>
        <td>${r.cab_type}</td>
        <td>${r.distance_km}</td>
        <td>₹${r.estimated_fare}</td>
        <td><button class="btn" onclick="acceptRide(${r.id})">Accept</button></td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Unable to connect to server.</td></tr>`;
  }
}

async function acceptRide(bookingId) {
  try {
    const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/accept`, {
      method: "PUT",
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      alert(data.message || "Unable to accept ride.");
      return;
    }

    loadRideRequests();
    loadMyRides();

  } catch (error) {
    console.error(error);
    alert("Unable to connect to server!");
  }
}

// ---- Step 5: My assigned rides ----
async function loadMyRides() {
  const tbody = document.getElementById("myRidesTableBody");

  try {
    const response = await fetch(`${API_BASE_URL}/bookings/driver/my`, {
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Unable to load your rides.</td></tr>`;
      return;
    }

    const rides = data.rides || [];

    document.getElementById("totalRides").innerText = rides.length;

    const ongoing = rides.filter(
      r => r.booking_status === "Accepted" || r.booking_status === "Ongoing"
    ).length;
    document.getElementById("ongoingRides").innerText = ongoing;

    const completed = rides.filter(r => r.booking_status === "Completed").length;
    document.getElementById("completedRides").innerText = completed;

    if (rides.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">You haven't accepted any rides yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = rides.map(r => {
      const canComplete = r.booking_status === "Accepted" || r.booking_status === "Ongoing";

      return `
        <tr>
          <td>${r.id}</td>
          <td>${r.pickup_location}</td>
          <td>${r.drop_location}</td>
          <td>${r.distance_km}</td>
          <td>₹${r.estimated_fare}</td>
          <td><span class="status status-${r.booking_status}">${r.booking_status}</span></td>
          <td>${
            canComplete
              ? `<button class="btn" onclick="completeRide(${r.id})">Complete</button>`
              : "-"
          }</td>
        </tr>
      `;
    }).join("");

  } catch (error) {
    console.error(error);
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Unable to connect to server.</td></tr>`;
  }
}

async function completeRide(bookingId) {
  try {
    const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/complete`, {
      method: "PUT",
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      alert(data.message || "Unable to complete ride.");
      return;
    }

    loadMyRides();

  } catch (error) {
    console.error(error);
    alert("Unable to connect to server!");
  }
}

// ---- Init ----
loadDriverProfile();
