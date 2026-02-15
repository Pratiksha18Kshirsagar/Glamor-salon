let allServices = [];
let allStaff = [];

document.addEventListener("DOMContentLoaded", () => {
    if (!requireAuth()) return;
    if (!isAdmin()) {
        showToast("Admin access required", "error");
        setTimeout(() => window.location.href = "services.html", 1000);
        return;
    }
    initAdminTabs();
    loadAdminServices();
});

// ============== TABS ==============
function initAdminTabs() {
    document.querySelectorAll(".tab").forEach(tab => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            document.querySelectorAll(".tab-content").forEach(c => {
                c.style.display = "none";
                c.classList.remove("active");
            });
            const target = document.getElementById(tab.dataset.tab + "Tab");
            target.style.display = "block";
            target.classList.add("active");

            if (tab.dataset.tab === "services") loadAdminServices();
            else if (tab.dataset.tab === "appointments") loadAdminAppointments();
            else if (tab.dataset.tab === "staff") loadAdminStaff();
            else if (tab.dataset.tab === "reviews") loadAdminReviews();
        });
    });
}

// ============== SERVICES MANAGEMENT ==============
async function loadAdminServices() {
    try {
        const res = await fetch(API_BASE + "/service/getAllServices");
        allServices = await res.json();
        renderServicesTable();
    } catch (error) {
        showToast("Failed to load services", "error");
    }
}

function renderServicesTable() {
    const tbody = document.getElementById("servicesTableBody");
    if (!allServices.length) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px">No services yet</td></tr>';
        return;
    }
    tbody.innerHTML = allServices.map(s => `
        <tr>
            <td style="font-weight:600;color:var(--text-primary)">${s.name}</td>
            <td><span class="service-badge">${s.category || 'Other'}</span></td>
            <td>${s.duration} min</td>
            <td style="color:var(--gold);font-weight:600">${formatPrice(s.price)}</td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-outline btn-sm" onclick="openEditService(${s.id})">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteService(${s.id})">Delete</button>
                </div>
            </td>
        </tr>
    `).join("");
}

function openAddService() {
    document.getElementById("serviceModalTitle").textContent = "Add Service";
    document.getElementById("editServiceId").value = "";
    document.getElementById("svcName").value = "";
    document.getElementById("svcCategory").value = "Hair";
    document.getElementById("svcDuration").value = "";
    document.getElementById("svcPrice").value = "";
    document.getElementById("svcDescription").value = "";
    document.getElementById("svcImage").value = "";
    document.getElementById("serviceModal").classList.add("active");
}

function openEditService(id) {
    const service = allServices.find(s => s.id === id);
    if (!service) return;
    document.getElementById("serviceModalTitle").textContent = "Edit Service";
    document.getElementById("editServiceId").value = id;
    document.getElementById("svcName").value = service.name;
    document.getElementById("svcCategory").value = service.category || "other";
    document.getElementById("svcDuration").value = service.duration;
    document.getElementById("svcPrice").value = service.price;
    document.getElementById("svcDescription").value = service.description || "";
    document.getElementById("svcImage").value = service.image || "";
    document.getElementById("serviceModal").classList.add("active");
}

async function submitService() {
    const id = document.getElementById("editServiceId").value;
    const data = {
        name: document.getElementById("svcName").value,
        category: document.getElementById("svcCategory").value,
        duration: parseInt(document.getElementById("svcDuration").value),
        price: parseFloat(document.getElementById("svcPrice").value),
        description: document.getElementById("svcDescription").value,
        image: document.getElementById("svcImage").value || "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400"
    };

    if (!data.name || !data.duration || !data.price || !data.description) {
        showToast("Please fill all required fields", "error");
        return;
    }

    try {
        if (id) {
            await apiPut(`/service/updateService/${id}`, data);
            showToast("Service updated ✨");
        } else {
            await apiPost("/service/createService", data);
            showToast("Service added ✨");
        }
        closeModal("serviceModal");
        loadAdminServices();
    } catch (error) {
        showToast(error.message || "Failed to save service", "error");
    }
}

async function deleteService(id) {
    if (!confirm("Are you sure you want to delete this service?")) return;
    try {
        await apiDelete(`/service/deleteService/${id}`);
        showToast("Service deleted");
        loadAdminServices();
    } catch (error) {
        showToast(error.message || "Delete failed", "error");
    }
}

// ============== APPOINTMENTS MANAGEMENT ==============
async function loadAdminAppointments() {
    try {
        const appointments = await apiGet("/admin/appointments");
        renderAppointmentsTable(appointments);
    } catch (error) {
        showToast("Failed to load appointments", "error");
    }
}

function renderAppointmentsTable(appointments) {
    const tbody = document.getElementById("appointmentsTableBody");
    if (!appointments.length) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:30px">No appointments</td></tr>';
        return;
    }
    tbody.innerHTML = appointments.map(a => `
        <tr>
            <td style="font-weight:500;color:var(--text-primary)">${a.customer?.name || 'N/A'}</td>
            <td>${a.Service?.name || 'N/A'}</td>
            <td>${a.staff?.name || 'Any'}</td>
            <td>${formatDate(a.date)}</td>
            <td>${a.timeSlot}</td>
            <td>${getStatusBadge(a.status)}</td>
            <td>${getPaymentBadge(a.paymentStatus)}</td>
            <td>
                <select class="status-select" onchange="updateAppointmentStatus(${a.id}, this.value)" ${a.status === 'cancelled' ? 'disabled' : ''}>
                    <option value="pending" ${a.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="confirmed" ${a.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                    <option value="completed" ${a.status === 'completed' ? 'selected' : ''}>Completed</option>
                    <option value="cancelled" ${a.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
            </td>
        </tr>
    `).join("");
}

async function updateAppointmentStatus(id, status) {
    try {
        await apiPut(`/appointment/update/${id}`, { status });
        showToast(`Appointment ${status}`);
        loadAdminAppointments();
    } catch (error) {
        showToast(error.message || "Update failed", "error");
    }
}

// ============== STAFF MANAGEMENT ==============
async function loadAdminStaff() {
    try {
        const res = await fetch(API_BASE + "/staff/all");
        allStaff = await res.json();
        // Also load services for assignment modal
        const svcRes = await fetch(API_BASE + "/service/getAllServices");
        allServices = await svcRes.json();
        renderStaffTable();
    } catch (error) {
        showToast("Failed to load staff", "error");
    }
}

function renderStaffTable() {
    const tbody = document.getElementById("staffTableBody");
    if (!allStaff.length) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px">No staff members</td></tr>';
        return;
    }
    tbody.innerHTML = allStaff.map(s => `
        <tr>
            <td style="font-weight:600;color:var(--text-primary)">${s.name}</td>
            <td>${s.email}</td>
            <td>${s.phoneNumber}</td>
            <td>
                <div class="service-badges">
                    ${(s.Services || []).map(svc => `<span class="service-badge">${svc.name}</span>`).join("")}
                    ${(!s.Services || !s.Services.length) ? '<span style="color:var(--text-muted);font-size:12px">No services assigned</span>' : ''}
                </div>
            </td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-success btn-sm" onclick="openAssignServices(${s.id}, '${s.name.replace(/'/g, "\\'")}')">Add Services</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteStaff(${s.id})">Remove</button>
                </div>
            </td>
        </tr>
    `).join("");
}

function openAddStaff() {
    document.getElementById("staffName").value = "";
    document.getElementById("staffEmail").value = "";
    document.getElementById("staffPhone").value = "";
    document.getElementById("staffPassword").value = "";
    document.getElementById("staffModal").classList.add("active");
}

async function submitStaff() {
    const data = {
        name: document.getElementById("staffName").value,
        email: document.getElementById("staffEmail").value,
        phoneNumber: document.getElementById("staffPhone").value,
        password: document.getElementById("staffPassword").value
    };
    if (!data.name || !data.email || !data.phoneNumber || !data.password) {
        showToast("All fields are required", "error");
        return;
    }
    try {
        await apiPost("/staff/create", data);
        showToast("Staff member added ✨");
        closeModal("staffModal");
        loadAdminStaff();
    } catch (error) {
        showToast(error.message || "Failed to add staff", "error");
    }
}

async function deleteStaff(id) {
    if (!confirm("Are you sure you want to remove this staff member?")) return;
    try {
        await apiDelete(`/staff/delete/${id}`);
        showToast("Staff member removed");
        loadAdminStaff();
    } catch (error) {
        showToast(error.message || "Delete failed", "error");
    }
}

// ============== ASSIGN SERVICES TO STAFF ==============
function openAssignServices(staffId, staffName) {
    document.getElementById("assignStaffId").value = staffId;
    document.getElementById("assignStaffName").textContent = `Assigning services to: ${staffName}`;

    const staff = allStaff.find(s => s.id === staffId);
    const assignedIds = (staff?.Services || []).map(s => s.id);

    const container = document.getElementById("serviceCheckboxes");
    container.innerHTML = allServices.map(svc => {
        const isAssigned = assignedIds.includes(svc.id);
        return `
            <label class="checkbox-item ${isAssigned ? 'checked' : ''}">
                <input type="checkbox" value="${svc.id}" ${isAssigned ? 'checked' : ''} onchange="this.parentElement.classList.toggle('checked', this.checked)">
                ${svc.name}
            </label>
        `;
    }).join("");

    document.getElementById("assignServiceModal").classList.add("active");
}

async function submitAssignServices() {
    const staffId = parseInt(document.getElementById("assignStaffId").value);
    const checkboxes = document.querySelectorAll("#serviceCheckboxes input[type='checkbox']");

    const staff = allStaff.find(s => s.id === staffId);
    const currentlyAssigned = (staff?.Services || []).map(s => s.id);

    const selectedIds = [];
    const toRemove = [];

    checkboxes.forEach(cb => {
        const svcId = parseInt(cb.value);
        if (cb.checked) {
            selectedIds.push(svcId);
        } else if (currentlyAssigned.includes(svcId)) {
            toRemove.push(svcId);
        }
    });

    // Only assign new ones (not already assigned)
    const toAdd = selectedIds.filter(id => !currentlyAssigned.includes(id));

    try {
        // Remove unchecked services
        for (let serviceId of toRemove) {
            await apiPost("/staff/remove-service", { staffId, serviceId });
        }

        // Add new services
        if (toAdd.length > 0) {
            await apiPost("/staff/assign-service", { staffId, serviceIds: toAdd });
        }

        showToast("Services updated ✨");
        closeModal("assignServiceModal");
        loadAdminStaff();
    } catch (error) {
        showToast(error.message || "Failed to update services", "error");
    }
}

// ============== REVIEWS MANAGEMENT ==============
let allReviews = [];

async function loadAdminReviews() {
    try {
        allReviews = await apiGet("/review/all");
        renderReviewsTable();
    } catch (error) {
        showToast("Failed to load reviews", "error");
    }
}

function renderReviewsTable() {
    const tbody = document.getElementById("reviewsTableBody");
    if (!allReviews.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:30px">No reviews yet</td></tr>';
        return;
    }
    tbody.innerHTML = allReviews.map(r => `
        <tr>
            <td style="font-weight:500;color:var(--text-primary)">${r.customer?.name || 'Anonymous'}</td>
            <td>${r.Service?.name || 'N/A'}</td>
            <td style="color:var(--gold);font-size:16px;letter-spacing:1px">${renderStars(r.rating)}</td>
            <td style="max-width:200px;font-size:13px;color:var(--text-secondary)">${r.comment || '<span style="color:var(--text-muted)">—</span>'}</td>
            <td style="max-width:200px;font-size:13px">${r.staffResponse ? `<span style="color:var(--purple-light)">${r.staffResponse}</span>` : '<span style="color:var(--text-muted)">No response</span>'}</td>
            <td>
                <button class="btn btn-primary btn-sm" onclick="openRespondModal(${r.id})">${r.staffResponse ? 'Edit Response' : 'Respond'}</button>
            </td>
        </tr>
    `).join("");
}

function openRespondModal(reviewId) {
    const review = allReviews.find(r => r.id === reviewId);
    if (!review) return;
    document.getElementById("respondReviewId").value = reviewId;
    document.getElementById("respondReviewInfo").innerHTML = `
        <div style="background:var(--bg-primary);border:1px solid var(--border-color);border-radius:10px;padding:14px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
                <strong style="color:var(--text-primary)">${review.customer?.name || 'Customer'}</strong>
                <span style="color:var(--gold)">${renderStars(review.rating)}</span>
            </div>
            <p style="color:var(--text-secondary);font-size:13px;font-style:italic;margin:0">${review.comment || 'No comment'}</p>
        </div>
    `;
    document.getElementById("responseText").value = review.staffResponse || "";
    document.getElementById("respondModal").classList.add("active");
}

async function submitResponse() {
    const id = document.getElementById("respondReviewId").value;
    const staffResponse = document.getElementById("responseText").value;
    if (!staffResponse.trim()) {
        showToast("Please write a response", "error");
        return;
    }
    try {
        await apiPut(`/review/respond/${id}`, { staffResponse });
        showToast("Response sent! ✨");
        closeModal("respondModal");
        loadAdminReviews();
    } catch (error) {
        showToast(error.message || "Failed to send response", "error");
    }
}

// ============== MODAL HELPERS ==============
function closeModal(id) {
    document.getElementById(id).classList.remove("active");
}

document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) overlay.classList.remove("active");
    });
});
