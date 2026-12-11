
// =====================================
// STICKER SEVA - THEME MANAGEMENT
// =====================================

const THEME_KEY = "stickerDonation_theme";

// Apply saved theme
function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);

    localStorage.setItem(THEME_KEY, theme);

    const status = document.getElementById("themeStatus");

    if (status) {
        status.innerText =
            "Current theme: " +
            (theme === "dark" ? "Dark" : "Light");
    }
}

// Load saved theme
const savedTheme = localStorage.getItem(THEME_KEY) || "light";

applyTheme(savedTheme);

// Light Mode Button
const lightThemeBtn = document.getElementById("lightThemeBtn");

if (lightThemeBtn) {
    lightThemeBtn.addEventListener("click", function () {
        applyTheme("light");
    });
}

// Dark Mode Button
const darkThemeBtn = document.getElementById("darkThemeBtn");

if (darkThemeBtn) {
    darkThemeBtn.addEventListener("click", function () {
        applyTheme("dark");
    });
}
