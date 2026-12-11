
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", async function () {

        const confirmLogout = confirm("Are you sure you want to logout?");

        if (!confirmLogout) return;

        logoutBtn.disabled = true;
        logoutBtn.textContent = "Logging out...";

        try {
            await auth.signOut();
            window.location.replace("login.html");

        } catch (error) {
            console.error("Logout Error:", error);
            alert("Logout failed. Please try again.");

            logoutBtn.disabled = false;
            logoutBtn.textContent = "Logout";
        }
    });
}
