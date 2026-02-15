document.getElementById("signupForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const userData = {
        name: document.getElementById("name").value,
        email: document.getElementById("email").value,
        password: document.getElementById("password").value,
        phoneNumber: document.getElementById("phoneNumber").value
    };

    try {
        const res = await fetch(API_BASE + "/user/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(userData)
        });
        const data = await res.json();

        if (!res.ok || data.error) {
            showToast(data.error || "Registration failed!", "error");
            return;
        }

        showToast("Registered Successfully!");
        setTimeout(() => {
            window.location.href = "login.html";
        }, 500);
    } catch (error) {
        showToast("Registration failed: " + error.message, "error");
    }
});
