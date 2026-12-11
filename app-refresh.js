// Refresh button for the installed app (PWA).
// An installed app has no browser refresh button, so this adds one in the
// header. It only appears when the site is opened as an installed app.
// Load it on every page that has the header (not needed on login.html).
(function () {

    const installed =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.navigator.standalone === true;

    if (!installed) return;

    const LABELS = { en: "Refresh", gu: "રિફ્રેશ" };

    function label() {

        let language = "en";

        try {
            language = localStorage.getItem("stickerDonation_language") || "en";
        } catch (error) { }

        return LABELS[language] || LABELS.en;
    }

    document.addEventListener("DOMContentLoaded", function () {

        const right = document.querySelector(".header-right");

        if (!right || right.querySelector(".refresh-btn")) return;

        const button = document.createElement("button");

        button.type = "button";
        button.className = "refresh-btn";
        button.title = label();
        button.setAttribute("aria-label", label());

        button.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
            'aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/>' +
            '<path d="M21 3v5h-5"/></svg>';

        button.addEventListener("click", function () {

            button.classList.add("spinning");

            // short pause so the spin is visible, then reload fresh data
            setTimeout(function () {
                window.location.reload();
            }, 250);
        });

        window.addEventListener("languageChanged", function () {
            button.title = label();
            button.setAttribute("aria-label", label());
        });

        const logout = right.querySelector("#logoutBtn");

        if (logout) {
            right.insertBefore(button, logout);
        } else {
            right.appendChild(button);
        }
    });

})();