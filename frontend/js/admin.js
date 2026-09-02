// ---- Auth / Role guard ----
if (!getToken()) {
  alert("Please login first.");
  window.location.href = "login.html";
}

const user = getUser();

if (!user || user.role !== "admin") {
  alert("Only admin can access this page.");
  window.location.href = "login.html";
}

const adminMessage = document.getElementById("adminMessage");

// ---- Tabs ----
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabButtons.forEach((b) => b.classList.remove("active"));
    tabPanels.forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");

    if (btn.dataset.tab === "users") loadUsers();
    if (btn.dataset.tab === "drivers") loadDrivers();
    if (btn.dataset.tab === "bookings") loadBookings();
    if (btn.dataset.tab === "payments") loadPayments();
  });
});

// ---- Overview ----
async function loadAdminDashboard() {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      adminMessage.style.color = "red";
      adminMessage.innerText = data.message || "Unable to load dashboard.";
      return;
    }

    const d = data.dashboard;

    document.getElementById("totalUsers").innerText = d.totalUsers;
    document.getElementById("totalDrivers").innerText = d.totalDrivers;
    document.getElementById("totalBookings").innerText = d.totalBookings;
    document.getElementById("completedRides").innerText = d.completedRides;
    document.getElementById("pendingRides").innerText = d.pendingRides;
    document.getElementById("totalRevenue").innerText = "₹" + d.totalRevenue;

  } catch (error) {
    console.error(error);
    adminMessage.style.color = "red";
    adminMessage.innerText = "Unable to connect to server.";
  }
}

// ---- Users ----
async function loadUsers() {
  const tbody = document.getElementById("usersTableBody");
  tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Loading...</td></tr>`;

  try {
    const response = await fetch(`${API_BASE_URL}/admin/users`, {
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Unable to load users.</td></tr>`;
      return;
    }

    const users = data.users || [];

    if (users.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No users found.</td></tr>`;
      return;
    }

    tbody.innerHTML = users.map(u => `
      <tr>
        <td>${u.id}</td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td>${u.phone || "-"}</td>
        <td>${u.role}</td>
        <td>${new Date(u.created_at).toLocaleDateString()}</td>
        <td>
          ${
            u.role === "admin"
              ? "-"
              : `<button class="btn btn-danger" onclick="deleteUser(${u.id})">Delete</button>`
          }
        </td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Unable to connect to server.</td></tr>`;
  }
}

async function deleteUser(userId) {
  if (!confirm("Delete this user? This cannot be undone.")) return;

  try {
    const response = await fetch(`${API_BASE_URL}/admin/users/${userId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      alert(data.message || "Unable to delete user.");
      return;
    }

    loadUsers();

  } catch (error) {
    console.error(error);
    alert("Unable to connect to server!");
  }
}

// ---- Drivers ----
async function loadDrivers() {
  const tbody = document.getElementById("driversTableBody");
  tbody.innerHTML = `<tr class="empty-row"><td colspan="8">Loading...</td></tr>`;

  try {
    const response = await fetch(`${API_BASE_URL}/admin/drivers`, {
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="8">Unable to load drivers.</td></tr>`;
      return;
    }

    const drivers = data.drivers || [];

    if (drivers.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="8">No drivers found.</td></tr>`;
      return;
    }

    tbody.innerHTML = drivers.map(d => {
      const isAvailable = d.availability === true || d.availability === "true";
      return `
        <tr>
          <td>${d.id}</td>
          <td>${d.name}</td>
          <td>${d.email}</td>
          <td>${d.license_number}</td>
          <td>${d.experience ?? "-"}</td>
          <td>${d.rating ?? "New"}</td>
          <td><span class="status ${isAvailable ? "status-Completed" : "status-Cancelled"}">${isAvailable ? "Online" : "Offline"}</span></td>
          <td><button class="btn btn-danger" onclick="deleteDriver(${d.id})">Delete</button></td>
        </tr>
      `;
    }).join("");

  } catch (error) {
    console.error(error);
    tbody.innerHTML = `<tr class="empty-row"><td colspan="8">Unable to connect to server.</td></tr>`;
  }
}

async function deleteDriver(driverId) {
  if (!confirm("Delete this driver profile? This cannot be undone.")) return;

  try {
    const response = await fetch(`${API_BASE_URL}/admin/drivers/${driverId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      alert(data.message || "Unable to delete driver.");
      return;
    }

    loadDrivers();

  } catch (error) {
    console.error(error);
    alert("Unable to connect to server!");
  }
}

// ---- Bookings ----
async function loadBookings() {
  const tbody = document.getElementById("bookingsTableBody");
  tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Loading...</td></tr>`;

  try {
    const response = await fetch(`${API_BASE_URL}/admin/bookings`, {
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Unable to load bookings.</td></tr>`;
      return;
    }

    const bookings = data.bookings || [];

    if (bookings.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No bookings found.</td></tr>`;
      return;
    }

    tbody.innerHTML = bookings.map(b => `
      <tr>
        <td>${b.id}</td>
        <td>${b.customer_name || "-"}</td>
        <td>${b.driver_name || "-"}</td>
        <td>${b.pickup_location}</td>
        <td>${b.drop_location}</td>
        <td>₹${b.estimated_fare}</td>
        <td><span class="status status-${b.booking_status}">${b.booking_status}</span></td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Unable to connect to server.</td></tr>`;
  }
}

// ---- Payments ----
async function loadPayments() {
  const tbody = document.getElementById("paymentsTableBody");
  tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Loading...</td></tr>`;

  try {
    const response = await fetch(`${API_BASE_URL}/admin/payments`, {
      headers: getAuthHeaders(),
    });

    const data = await response.json();

    if (!data.success) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Unable to load payments.</td></tr>`;
      return;
    }

    const payments = data.payments || [];

    if (payments.length === 0) {
      tbody.innerHTML = `<tr class="empty-row"><td colspan="6">No payments found.</td></tr>`;
      return;
    }

    tbody.innerHTML = payments.map(p => `
      <tr>
        <td>${p.id}</td>
        <td>${p.customer_name || "-"}</td>
        <td>₹${p.amount}</td>
        <td>${p.payment_method}</td>
        <td><span class="status status-${p.payment_status}">${p.payment_status}</span></td>
        <td>${p.transaction_id || "-"}</td>
      </tr>
    `).join("");

  } catch (error) {
    console.error(error);
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Unable to connect to server.</td></tr>`;
  }
}

// ---- Init ----
loadAdminDashboard();
