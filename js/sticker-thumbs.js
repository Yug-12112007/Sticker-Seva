// Shows a small sticker photo before the sticker name in the
// Daily Entry and History tables (desktop and mobile).
// Uses the sticker photos already saved on the device (no extra Firebase reads).
(function () {

    const STICKERS_CACHE = "stickerDonation_stickers";

    const bodyIds = [
        "dailyStockBody",      // Daily Entry: stock table
        "transferHistoryBody", // Daily Entry: today's transfers
        "historyTableBody",    // History: donation details
        "historyTransferBody"  // History: transfer history
    ];

    let lastRaw = null;
    let byId = {};
    let byName = {};

    function loadStickers() {

        let raw = null;

        try {
            raw = localStorage.getItem(STICKERS_CACHE);
        } catch (error) {
            return;
        }

        if (raw === lastRaw) return;

        lastRaw = raw;
        byId = {};
        byName = {};

        try {
            (JSON.parse(raw) || []).forEach(function (sticker) {

                if (!sticker || !sticker.imageData) return;

                byId[sticker.id] = sticker.imageData;

                if (sticker.name) {
                    byName[sticker.name.trim()] = sticker.imageData;
                }
            });
        } catch (error) {
            console.error("Sticker thumbs cache error:", error);
        }
    }

    function addThumbs(body) {

        loadStickers();

        body.querySelectorAll("tr").forEach(function (row) {

            const cell = row.children[0];

            if (!cell || cell.colSpan > 1) return;
            if (cell.querySelector(".sticker-thumb")) return;

            const name = cell.textContent.trim();

            const source =
                (row.dataset.stickerId && byId[row.dataset.stickerId]) ||
                byName[name];

            if (!source) return;

            const img = document.createElement("img");

            img.className = "sticker-thumb";
            img.src = source;
            img.alt = "";
            img.setAttribute("aria-hidden", "true");

            cell.insertBefore(img, cell.firstChild);
        });
    }

    bodyIds.forEach(function (id) {

        const body = document.getElementById(id);

        if (!body) return;

        addThumbs(body);

        // Rows are created by daily-entry.js / history.js, so watch for them
        new MutationObserver(function () {
            addThumbs(body);
        }).observe(body, { childList: true });
    });

})();