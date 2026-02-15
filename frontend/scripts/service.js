let allServices = [];
let activeCategory = "All";

async function loadServices() {
    try {
        const res = await fetch(API_BASE + "/service/getAllServices");
        allServices = await res.json();
        buildFilterButtons();
        renderServices();
    } catch (error) {
        document.getElementById("servicesGrid").innerHTML = '<p style="color:var(--text-muted);text-align:center">Failed to load services</p>';
    }
}

function buildFilterButtons() {
    const categories = ["All", ...new Set(allServices.map(s => s.category).filter(Boolean))];
    const container = document.getElementById("filterButtons");
    container.innerHTML = categories.map(cat =>
        `<button class="filter-btn ${cat === activeCategory ? 'active' : ''}" data-category="${cat}">${cat.charAt(0).toUpperCase() + cat.slice(1)}</button>`
    ).join("");

    container.querySelectorAll(".filter-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            activeCategory = btn.dataset.category;
            container.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            renderServices();
        });
    });
}

function renderServices() {
    const filtered = activeCategory === "All" ? allServices : allServices.filter(s => s.category === activeCategory);
    const grid = document.getElementById("servicesGrid");

    if (filtered.length === 0) {
        grid.innerHTML = '<p style="color:var(--text-muted);text-align:center;grid-column:1/-1;padding:40px">No services found in this category</p>';
        return;
    }

    grid.innerHTML = filtered.map(service => `
        <div class="service-card">
            <img src="${service.image || 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400'}" alt="${service.name}" onerror="this.src='https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400'">
            <div class="service-content">
                <span class="service-category">${service.category || 'Other'}</span>
                <h3>${service.name}</h3>
                <p>${service.description}</p>
                <div class="service-meta">
                    <span class="service-price">${formatPrice(service.price)}</span>
                    <span class="service-duration">⏱ ${service.duration} min</span>
                </div>
                <button class="btn btn-primary" onclick="bookService(${service.id})">Book Now</button>
            </div>
        </div>
    `).join("");
}

function bookService(serviceId) {
    if (!isLoggedIn()) {
        showToast("Please login to book an appointment", "error");
        setTimeout(() => window.location.href = "login.html", 1000);
        return;
    }
    window.location.href = `booking.html?serviceId=${serviceId}`;
}

// ============== REVIEWS ==============
async function loadAllReviews() {
    const grid = document.getElementById("reviewsGrid");
    try {
        const res = await fetch(API_BASE + "/review/all");
        const reviews = await res.json();

        if (!Array.isArray(reviews) || reviews.length === 0) {
            grid.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:40px;grid-column:1/-1">No reviews yet. Be the first to share your experience!</p>';
            return;
        }

        grid.innerHTML = reviews.map(r => `
            <div class="review-card">
                <div class="review-header">
                    <div class="review-avatar">${(r.customer?.name || 'U').charAt(0).toUpperCase()}</div>
                    <div>
                        <div class="review-name">${r.customer?.name || 'Anonymous'}</div>
                        <div class="review-service">${r.Service?.name || 'Service'}</div>
                    </div>
                    <div class="review-stars">${renderStars(r.rating)}</div>
                </div>
                ${r.comment ? `<p class="review-comment">"${r.comment}"</p>` : ''}
                ${r.staffResponse ? `
                    <div class="staff-response">
                        <span class="response-label">💬 Salon Response:</span>
                        <p>${r.staffResponse}</p>
                    </div>
                ` : ''}
                <div class="review-date">${new Date(r.createdAt).toLocaleDateString("en-IN", { year: 'numeric', month: 'short', day: 'numeric' })}</div>
            </div>
        `).join("");
    } catch (error) {
        grid.innerHTML = '<p style="color:var(--text-muted);text-align:center;grid-column:1/-1">Failed to load reviews</p>';
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadServices();
    loadAllReviews();
});
