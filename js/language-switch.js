// Replaces the plain language dropdown with a clean two-button switch
// (English | ગુજરાતી). The original <select id="languageSelect"> stays on the
// page (hidden) so language.js keeps working exactly as before.
// Load it right AFTER js/language.js.
(function () {

    document.addEventListener("DOMContentLoaded", function () {

        const select = document.getElementById("languageSelect");

        if (!select) return;

        const languages = [
            { value: "en", long: "English", short: "EN" },
            { value: "gu", long: "ગુજરાતી", short: "ગુ" }
        ];

        const wrapper = document.createElement("div");

        wrapper.className = "lang-switch";
        wrapper.setAttribute("role", "group");
        wrapper.setAttribute("aria-label", "Language");

        const buttons = languages.map(function (language) {

            const button = document.createElement("button");

            button.type = "button";
            button.dataset.value = language.value;
            button.setAttribute("lang", language.value);

            const long = document.createElement("span");
            long.className = "long";
            long.textContent = language.long;

            const short = document.createElement("span");
            short.className = "short";
            short.textContent = language.short;

            button.append(long, short);

            button.addEventListener("click", function () {

                if (select.value !== language.value) {

                    select.value = language.value;

                    // language.js listens to this event
                    select.dispatchEvent(new Event("change", { bubbles: true }));
                }

                sync();
            });

            wrapper.appendChild(button);

            return button;
        });

        function sync() {

            buttons.forEach(function (button) {

                const active = button.dataset.value === select.value;

                button.classList.toggle("active", active);
                button.setAttribute("aria-pressed", active ? "true" : "false");
            });
        }

        select.classList.add("lang-select-hidden");
        select.setAttribute("aria-hidden", "true");
        select.tabIndex = -1;

        select.after(wrapper);

        window.addEventListener("languageChanged", sync);

        sync();
    });

})();