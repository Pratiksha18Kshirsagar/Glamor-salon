let services = [];
let selectedRating = 0;

document.addEventListener("DOMContentLoaded", () => {
    if (!requireAuth()) return;
    initTabs();
    loadBookingData();
    initStarRating();
    setMinDate();
});

// ============== TABS ==============
function initTabs() {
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
            if (tab.dataset.tab === "myAppointments") loadMyAppointments();
        });
    });
}

// ============== BOOKING FORM ==============
async function loadBookingData() {
    try {
        const res = await fetch(API_BASE + "/service/getAllServices");
        services = await res.json();

        const serviceSelect = document.getElementById("serviceSelect");
        services.forEach(s => {
            const opt = document.createElement("option");
            opt.value = s.id;
            opt.textContent = `${s.name} — ${formatPrice(s.price)} (${s.duration} min)`;
            opt.dataset.price = s.price;
            opt.dataset.duration = s.duration;
            opt.dataset.name = s.name;
            serviceSelect.appendChild(opt);
        });

        // Pre-select if coming from services page
        const params = new URLSearchParams(window.location.search);
        if (params.get("serviceId")) {
            serviceSelect.value = params.get("serviceId");
            onServiceChange();
        }

        serviceSelect.addEventListener("change", onServiceChange);
        document.getElementById("staffSelect").addEventListener("change", updateSummary);
        document.getElementById("dateInput").addEventListener("change", loadTimeSlots);
        document.getElementById("timeSelect").addEventListener("change", updateSummary);
        document.getElementById("bookBtn").addEventListener("click", handleBooking);
    } catch (error) {
        showToast("Failed to load services", "error");
    }
}

function setMinDate() {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("dateInput").min = today;
    document.getElementById("dateInput").value = today;
    document.getElementById("rescheduleDate").min = today;
}

async function onServiceChange() {
    const serviceId = document.getElementById("serviceSelect").value;
    if (!serviceId) return;

    // Load staff for this service
    try {
        const staffRes = await fetch(API_BASE + "/staff/for-service/" + serviceId);
        const staff = await staffRes.json();
        const staffSelect = document.getElementById("staffSelect");
        staffSelect.innerHTML = '<option value="">Any available stylist</option>';
        if (Array.isArray(staff)) {
            staff.forEach(s => {
                const opt = document.createElement("option");
                opt.value = s.id;
                opt.textContent = s.name;
                staffSelect.appendChild(opt);
            });
        }
    } catch (e) { /* ignore */ }

    loadTimeSlots();
    updateSummary();
}

async function loadTimeSlots() {
    const date = document.getElementById("dateInput").value;
    const staffId = document.getElementById("staffSelect").value;
    if (!date) return;

    const timeSelect = document.getElementById("timeSelect");
    timeSelect.innerHTML = '<option value="">Loading...</option>';

    try {
        let url = API_BASE + `/appointment/available-slots?date=${date}`;
        if (staffId) url += `&staffId=${staffId}`;

        const res = await fetch(url, { headers: { "Authorization": getToken() } });
        const slots = await res.json();

        timeSelect.innerHTML = '<option value="">Choose a time</option>';
        if (Array.isArray(slots)) {
            slots.forEach(slot => {
                const opt = document.createElement("option");
                opt.value = slot;
                opt.textContent = slot;
                timeSelect.appendChild(opt);
            });
        }
    } catch (error) {
        timeSelect.innerHTML = '<option value="">Failed to load slots</option>';
    }
    updateSummary();
}

function updateSummary() {
    const serviceSelect = document.getElementById("serviceSelect");
    const selected = serviceSelect.options[serviceSelect.selectedIndex];
    const staffSelect = document.getElementById("staffSelect");
    const staffSelected = staffSelect.options[staffSelect.selectedIndex];
    const date = document.getElementById("dateInput").value;
    const time = document.getElementById("timeSelect").value;

    document.getElementById("sumService").textContent = selected?.dataset?.name || "—";
    document.getElementById("sumStaff").textContent = staffSelected?.textContent || "Any available";
    document.getElementById("sumDate").textContent = date ? formatDate(date) : "—";
    document.getElementById("sumTime").textContent = time || "—";
    document.getElementById("sumDuration").textContent = selected?.dataset?.duration ? selected.dataset.duration + " min" : "—";
    document.getElementById("sumTotal").textContent = selected?.dataset?.price ? formatPrice(selected.dataset.price) : "₹0";

    const bookBtn = document.getElementById("bookBtn");
    bookBtn.disabled = !(serviceSelect.value && date && time);
}

async function handleBooking() {
    const serviceId = document.getElementById("serviceSelect").value;
    const staffId = document.getElementById("staffSelect").value;
    const date = document.getElementById("dateInput").value;
    const timeSlot = document.getElementById("timeSelect").value;
    const notes = document.getElementById("notesInput").value;

    if (!serviceId || !date || !timeSlot) {
        showToast("Please fill all required fields", "error");
        return;
    }

    try {
        const bookRes = await apiPost("/appointment/create", {
            serviceId: parseInt(serviceId),
            staffId: staffId ? parseInt(staffId) : null,
            date, timeSlot, notes
        });

        const appointmentId = bookRes.appointment.id;

        // Create Razorpay order
        try {
            const orderRes = await apiPost("/payment/create-order", { appointmentId });
            const options = {
                key: orderRes.keyId,
                amount: orderRes.amount,
                currency: orderRes.currency,
                name: "Glamour Salon",
                description: "Appointment Payment",
                order_id: orderRes.orderId,
                handler: async function (response) {
                    try {
                        await apiPost("/payment/verify", {
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        });
                        showToast("Payment successful! Appointment confirmed ✨");
                        switchToAppointments();
                    } catch (err) {
                        showToast("Payment verification failed", "error");
                    }
                },
                prefill: {
                    name: getUser()?.name || "",
                    email: getUser()?.email || ""
                },
                theme: { color: "#7c3aed" }
            };
            const rzp = new Razorpay(options);
            rzp.open();
        } catch (payErr) {
            // Payment creation failed but booking was created
            showToast("Appointment booked! Payment can be done later.", "success");
            switchToAppointments();
        }
    } catch (error) {
        showToast(error.message || "Booking failed", "error");
    }
}

function switchToAppointments() {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.querySelector('[data-tab="myAppointments"]').classList.add("active");
    document.querySelectorAll(".tab-content").forEach(c => c.style.display = "none");
    document.getElementById("myAppointmentsTab").style.display = "block";
    loadMyAppointments();
}

// ============== MY APPOINTMENTS ==============
async function loadMyAppointments() {
    const container = document.getElementById("appointmentsList");
    container.innerHTML = '<div class="loading"><div class="spinner"></div>Loading...</div>';

    try {
        const appointments = await apiGet("/appointment/my");
        if (!appointments.length) {
            container.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:40px">No appointments yet. Book your first appointment!</p>';
            return;
        }

        container.innerHTML = appointments.map(appt => {
            const canReschedule = appt.status === "pending" || appt.status === "confirmed";
            const canCancel = appt.status !== "completed" && appt.status !== "cancelled";
            const canPay = appt.paymentStatus === "unpaid" && appt.status !== "cancelled";
            const canReview = appt.status === "completed";

            return `
            <div class="appointment-card">
                <div class="appt-details">
                    <h4>${appt.Service?.name || "Service"}</h4>
                    <div class="appt-info">
                        <span>📅 ${formatDate(appt.date)}</span>
                        <span>🕐 ${appt.timeSlot}</span>
                        <span>👤 ${appt.staff?.name || "Any stylist"}</span>
                        <span>⏱ ${appt.Service?.duration || 0} min</span>
                    </div>
                    <div class="appt-badges">
                        ${getStatusBadge(appt.status)}
                        ${getPaymentBadge(appt.paymentStatus)}
                    </div>
                </div>
                <div class="appt-actions">
                    ${canPay ? `<button class="btn btn-gold btn-sm" onclick="payForAppointment(${appt.id})">💳 Pay ${formatPrice(appt.Service?.price || 0)}</button>` : ''}
                    ${canReschedule ? `<button class="btn btn-outline btn-sm" onclick="openReschedule(${appt.id})">📅 Reschedule</button>` : ''}
                    ${canCancel ? `<button class="btn btn-danger btn-sm" onclick="cancelAppointment(${appt.id})">❌ Cancel</button>` : ''}
                    ${canReview ? `<button class="btn btn-primary btn-sm" onclick="openReview(${appt.id})">⭐ Review</button>` : ''}
                </div>
            </div>`;
        }).join("");
    } catch (error) {
        container.innerHTML = '<p style="text-align:center;color:var(--danger);padding:40px">Failed to load appointments</p>';
    }
}

// ============== ACTIONS ==============
async function cancelAppointment(id) {
    if (!confirm("Are you sure you want to cancel this appointment?")) return;
    try {
        await apiPut(`/appointment/cancel/${id}`, {});
        showToast("Appointment cancelled");
        loadMyAppointments();
    } catch (error) {
        showToast(error.message || "Cancel failed", "error");
    }
}

function openReschedule(id) {
    document.getElementById("rescheduleId").value = id;
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("rescheduleDate").value = today;
    document.getElementById("rescheduleModal").classList.add("active");

    document.getElementById("rescheduleDate").addEventListener("change", async function () {
        const date = this.value;
        const timeSelect = document.getElementById("rescheduleTime");
        timeSelect.innerHTML = '<option value="">Loading...</option>';
        try {
            const res = await fetch(API_BASE + `/appointment/available-slots?date=${date}`, {
                headers: { "Authorization": getToken() }
            });
            const slots = await res.json();
            timeSelect.innerHTML = '<option value="">Choose a time</option>';
            slots.forEach(slot => {
                const opt = document.createElement("option");
                opt.value = slot;
                opt.textContent = slot;
                timeSelect.appendChild(opt);
            });
        } catch (e) {
            timeSelect.innerHTML = '<option value="">Error loading</option>';
        }
    });
}

async function submitReschedule() {
    const id = document.getElementById("rescheduleId").value;
    const date = document.getElementById("rescheduleDate").value;
    const timeSlot = document.getElementById("rescheduleTime").value;
    if (!date || !timeSlot) {
        showToast("Please select date and time", "error");
        return;
    }
    try {
        await apiPut(`/appointment/reschedule/${id}`, { date, timeSlot });
        showToast("Appointment rescheduled ✨");
        closeModal("rescheduleModal");
        loadMyAppointments();
    } catch (error) {
        showToast(error.message || "Reschedule failed", "error");
    }
}

async function payForAppointment(appointmentId) {
    try {
        const orderRes = await apiPost("/payment/create-order", { appointmentId });
        const options = {
            key: orderRes.keyId,
            amount: orderRes.amount,
            currency: orderRes.currency,
            name: "Glamour Salon",
            description: "Appointment Payment",
            order_id: orderRes.orderId,
            handler: async function (response) {
                try {
                    await apiPost("/payment/verify", {
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature
                    });
                    showToast("Payment successful! ✨");
                    loadMyAppointments();
                } catch (err) {
                    showToast("Payment verification failed", "error");
                }
            },
            prefill: { name: getUser()?.name, email: getUser()?.email },
            theme: { color: "#7c3aed" }
        };
        const rzp = new Razorpay(options);
        rzp.open();
    } catch (error) {
        showToast(error.message || "Payment failed", "error");
    }
}

// ============== REVIEW ==============
function initStarRating() {
    document.querySelectorAll("#starRating .star").forEach(star => {
        star.addEventListener("click", () => {
            selectedRating = parseInt(star.dataset.value);
            document.querySelectorAll("#starRating .star").forEach((s, i) => {
                s.classList.toggle("active", i < selectedRating);
            });
        });
        star.addEventListener("mouseenter", () => {
            const val = parseInt(star.dataset.value);
            document.querySelectorAll("#starRating .star").forEach((s, i) => {
                s.style.color = i < val ? "var(--gold)" : "var(--text-muted)";
            });
        });
    });
    document.getElementById("starRating").addEventListener("mouseleave", () => {
        document.querySelectorAll("#starRating .star").forEach((s, i) => {
            s.style.color = i < selectedRating ? "var(--gold)" : "var(--text-muted)";
        });
    });
}

function openReview(appointmentId) {
    document.getElementById("reviewAppointmentId").value = appointmentId;
    selectedRating = 0;
    document.querySelectorAll("#starRating .star").forEach(s => s.classList.remove("active"));
    document.getElementById("reviewComment").value = "";
    document.getElementById("reviewModal").classList.add("active");
}

async function submitReview() {
    const appointmentId = document.getElementById("reviewAppointmentId").value;
    const comment = document.getElementById("reviewComment").value;
    if (!selectedRating) {
        showToast("Please select a rating", "error");
        return;
    }
    try {
        await apiPost("/review/create", {
            appointmentId: parseInt(appointmentId),
            rating: selectedRating,
            comment
        });
        showToast("Review submitted! Thank you! ⭐");
        closeModal("reviewModal");
        loadMyAppointments();
    } catch (error) {
        showToast(error.message || "Review failed", "error");
    }
}

// ============== MODAL HELPERS ==============
function closeModal(id) {
    document.getElementById(id).classList.remove("active");
}

// Close modals on overlay click
document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) overlay.classList.remove("active");
    });
});
