// Daily Entry helper (mobile friendly)
// 1. Adds labels to each cell of the stock table (used by the card view)
// 2. Makes fast daily entry easier: number keypad, tap selects the "0",
//    Enter / "Next" key jumps to the next box.
(function () {

    const body = document.getElementById("dailyStockBody");
    if (!body) return;

    const fields = [
        "carMorning", "carExtra", "carReturned", "carDonated",
        "homeMorning", "homeExtra", "homeReturned", "homeDonated"
    ];

    function text(key) {
        return window.getLanguageText ? window.getLanguageText(key) : key;
    }

    function prepare() {

        body.querySelectorAll("tr[data-sticker-id]").forEach(function (row) {

            Array.from(row.children).slice(1).forEach(function (cell, index) {
                if (fields[index]) {
                    cell.setAttribute("data-label", text(fields[index]));
                }
            });

            row.querySelectorAll("input[type='number']").forEach(function (input) {
                input.setAttribute("inputmode", "numeric");
                input.setAttribute("enterkeyhint", "next");
            });
        });
    }

    // Rows are created by daily-entry.js, so watch for them
    new MutationObserver(prepare).observe(body, { childList: true });

    window.addEventListener("languageChanged", prepare);

    // Tap on a box selects its value, so typing replaces the 0
    body.addEventListener("focusin", function (event) {
        const input = event.target;

        if (input.matches("input[type='number']")) {
            setTimeout(function () {
                try { input.select(); } catch (error) { }
            }, 0);
        }
    });

    // Enter / Next moves to the next enabled box
    body.addEventListener("keydown", function (event) {

        if (event.key !== "Enter") return;

        const input = event.target;

        if (!input.matches("input[type='number']")) return;

        event.preventDefault();

        const inputs = Array.from(
            body.querySelectorAll("input[type='number']:not([disabled])")
        );

        const next = inputs[inputs.indexOf(input) + 1];

        if (next) {
            next.focus();
        } else {
            input.blur();
        }
    });

    prepare();

})();