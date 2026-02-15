const API_BASE = "http://localhost:4000";

// ============== AUTH UTILITIES ==============
function getToken() {
    return localStorage.getItem("token");
}

function getUser() {
    const userStr = localStorage.getItem("user");
    if (userStr) {
        try { return JSON.parse(userStr); } catch (e) { return null; }
    }
    return null;
}

function isLoggedIn() {
    return !!getToken();
}

function isAdmin() {
    const user = getUser();
    return user && user.role === "admin";
}

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
}

function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = "login.html";
        return false;
    }
    return true;
}

// ============== API HELPERS ==============
async function apiGet(endpoint) {
    const res = await fetch(API_BASE + endpoint, {
        headers: { "Authorization": getToken() }
    });
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${res.status})`);
    }
    return res.json();
}

async function apiPost(endpoint, body) {
    const res = await fetch(API_BASE + endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": getToken()
        },
        body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
}

async function apiPut(endpoint, body) {
    const res = await fetch(API_BASE + endpoint, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": getToken()
        },
        body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
}

async function apiDelete(endpoint) {
    const res = await fetch(API_BASE + endpoint, {
        method: "DELETE",
        headers: { "Authorization": getToken() }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
}

// ============== TOAST / NOTIFICATION ==============
function showToast(message, type = "success") {
    // Remove existing toasts
    document.querySelectorAll(".toast").forEach(t => t.remove());
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateX(100px)";
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============== NAVBAR ==============
function renderNavbar() {
    const user = getUser();
    const loggedIn = isLoggedIn();
    const admin = isAdmin();
    const currentPage = window.location.pathname.split("/").pop();

    const nav = document.createElement("nav");
    nav.className = "navbar";
    nav.innerHTML = `
        <div class="nav-left">
            <a href="services.html" class="logo" style="text-decoration:none">✨ <span>Glamour</span> Salon</a>
        </div>
        <div class="nav-center">
            <a href="services.html" class="nav-link ${currentPage === 'services.html' ? 'active' : ''}">Services</a>
            ${loggedIn ? `<a href="booking.html" class="nav-link ${currentPage === 'booking.html' ? 'active' : ''}">My Bookings</a>` : ''}
            ${admin ? `<a href="admin.html" class="nav-link ${currentPage === 'admin.html' ? 'active' : ''}">Admin</a>` : ''}
        </div>
        <div class="nav-right">
            ${loggedIn ? `
                ${admin ? '<span class="nav-badge">ADMIN</span>' : ''}
                <span style="color: var(--text-secondary); font-size: 14px;">${user?.name || 'User'}</span>
                <button class="btn btn-outline btn-sm" onclick="logout()">Logout</button>
            ` : `
                <a href="login.html" class="btn btn-outline btn-sm">Login</a>
                <a href="signup.html" class="btn btn-primary btn-sm">Sign Up</a>
            `}
        </div>
    `;

    // Insert at the beginning of body
    document.body.insertBefore(nav, document.body.firstChild);
}

// ============== UTILITY FUNCTIONS ==============
function formatDate(dateStr) {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-IN", { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

function formatPrice(price) {
    return "₹" + Number(price).toLocaleString("en-IN");
}

function getStatusBadge(status) {
    const colors = {
        pending: "badge-yellow",
        confirmed: "badge-blue",
        completed: "badge-green",
        cancelled: "badge-red"
    };
    return `<span class="badge ${colors[status] || 'badge-purple'}">${status}</span>`;
}

function getPaymentBadge(status) {
    const colors = {
        unpaid: "badge-red",
        paid: "badge-green",
        refunded: "badge-yellow"
    };
    return `<span class="badge ${colors[status] || 'badge-purple'}">${status}</span>`;
}

function renderStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += i <= rating ? '★' : '☆';
    }
    return `<span class="stars">${stars}</span>`;
}

// Initialize navbar on load
document.addEventListener("DOMContentLoaded", () => {
    renderNavbar();
});
