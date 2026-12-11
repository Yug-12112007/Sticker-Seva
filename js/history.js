document.addEventListener("DOMContentLoaded", function () {

    // ------------------------------------
    // HTML ELEMENTS
    // ------------------------------------

    const historyDate = document.getElementById("historyDate");

    const carTotal = document.getElementById("carTotal");
    const homeTotal = document.getElementById("homeTotal");
    const grandTotal = document.getElementById("grandTotal");

    const historyTableBody = document.getElementById("historyTableBody");
    const historyMessage = document.getElementById("historyMessage");
    const historyTransferBody = document.getElementById("historyTransferBody");
    const allDatesHistoryBody = document.getElementById("allDatesHistoryBody");

    // ------------------------------------
    // TRANSLATION HELPERS
    // ------------------------------------

    function ht(key) {
        return window.getLanguageText
            ? window.getLanguageText(key)
            : key;
    }

    // same as ht(), but falls back to English if the key is missing
    function t(key, fallback) {

        const value = ht(key);

        return value === key ? fallback : value;
    }

    // ------------------------------------
    // CACHE KEYS
    // ------------------------------------

    const STICKERS_CACHE = "stickerDonation_stickers";
    const ENTRIES_CACHE = "stickerDonation_entries";
    const PENDING_CACHE = "stickerDonation_pending";

    const ADMIN_UID = "06kkbCDcGTZXyxOjuXoyvtzSXHz1";

    let currentUser = null;
    let currentStickers = [];
    let firebaseReady = false;
    let refreshRunning = false;
    let isAdmin = false;

    // ------------------------------------
    // LOCAL STORAGE
    // ------------------------------------

    function getLocalData(key, fallback) {

        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : fallback;

        } catch (error) {
            console.error("History Cache Error:", error);
            return fallback;
        }
    }

    function setLocalData(key, data) {

        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;

        } catch (error) {
            console.error("History Cache Save Error:", error);
            return false;
        }
    }

    // ------------------------------------
    // TODAY DATE
    // ------------------------------------

    function getTodayDate() {

        const today = new Date();

        return [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");
    }

    // 2026-11-21  ->  21-11-2026
    function formatDisplayDate(isoDate) {

        const parts = String(isoDate || "").split("-");

        return parts.length === 3
            ? parts[2] + "-" + parts[1] + "-" + parts[0]
            : (isoDate || "-");
    }

    historyDate.value = getTodayDate();

    // ------------------------------------
    // GET ALL LOCAL RECORDS
    // ------------------------------------

    function getAllCachedRecords() {

        const cachedEntries = getLocalData(ENTRIES_CACHE, {});
        const pendingEntries = getLocalData(PENDING_CACHE, {});

        return Object.values({
            ...cachedEntries,
            ...pendingEntries
        });
    }

    // ------------------------------------
    // LOAD LOCAL HISTORY
    // ------------------------------------

    function loadLocalHistory() {

        currentStickers = getLocalData(STICKERS_CACHE, []);

        const records = getAllCachedRecords();

        loadHistoryFromRecords(records, currentStickers);
        renderAllDatesHistory(records);

        if (!navigator.onLine) {
            historyMessage.textContent = ht("offlineHistory");
        }

        console.log("History loaded from Local Storage");
    }

    // ------------------------------------
    // LOAD SELECTED DATE
    // ------------------------------------

    function loadHistoryFromRecords(records, stickers) {

        const date = historyDate.value;

        const dailyEntry = records.find(function (record) {
            return record.date === date;
        }) || null;

        renderDonationHistory(stickers, dailyEntry);
        renderTransferHistory(dailyEntry);
    }

    // ------------------------------------
    // DONATION CALCULATIONS
    // ------------------------------------

    function calculateTotals(record) {

        let car = 0;
        let home = 0;

        (record?.stickers || []).forEach(function (sticker) {

            car += Number(sticker.carDonated) || 0;
            home += Number(sticker.homeDonated) || 0;

        });

        return {
            car: car,
            home: home,
            total: car + home
        };
    }

    // ------------------------------------
    // RENDER DONATION HISTORY
    // ------------------------------------

    function renderDonationHistory(stickers, dailyEntry) {

        historyTableBody.innerHTML = "";

        let totalCar = 0;
        let totalHome = 0;

        const savedStickers = dailyEntry?.stickers || [];
        const allStickers = [...stickers];

        // Include old sticker names from saved records
        savedStickers.forEach(function (saved) {

            const exists = allStickers.some(function (sticker) {
                return sticker.id === saved.stickerId;
            });

            if (!exists) {
                allStickers.push({
                    id: saved.stickerId,
                    name: saved.stickerName
                });
            }
        });

        if (allStickers.length === 0) {

            historyTableBody.innerHTML =
                `<tr><td colspan="9">${ht("noStickersFound")}</td></tr>`;

            updateSummary(0, 0);

            historyMessage.textContent = ht("noStickerRecords");

            return;
        }

        allStickers.forEach(function (sticker) {

            const saved = savedStickers.find(function (item) {
                return item.stickerId === sticker.id;
            });

            const carMorning = Number(saved?.carMorning) || 0;
            const carExtra = Number(saved?.carExtra) || 0;
            const carReturned = Number(saved?.carReturned) || 0;
            const carDonated = Number(saved?.carDonated) || 0;

            const homeMorning = Number(saved?.homeMorning) || 0;
            const homeExtra = Number(saved?.homeExtra) || 0;
            const homeReturned = Number(saved?.homeReturned) || 0;
            const homeDonated = Number(saved?.homeDonated) || 0;

            totalCar += carDonated;
            totalHome += homeDonated;

            const row = document.createElement("tr");

            const values = [

                sticker.name || saved?.stickerName || "Sticker",

                carMorning,
                carExtra,
                carReturned,
                carDonated,

                homeMorning,
                homeExtra,
                homeReturned,
                homeDonated

            ];

            values.forEach(function (value) {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);

            });

            historyTableBody.appendChild(row);

        });

        updateSummary(totalCar, totalHome);

        historyMessage.textContent = dailyEntry
            ? ht("donationHistoryLoaded")
            : ht("noEntryForDate");
    }

    // ------------------------------------
    // UPDATE SUMMARY
    // ------------------------------------

    function updateSummary(car, home) {

        carTotal.textContent = car;
        homeTotal.textContent = home;
        grandTotal.textContent = car + home;

    }

    // ------------------------------------
    // TRANSFER HISTORY
    // ------------------------------------

    function renderTransferHistory(dailyEntry) {

        historyTransferBody.innerHTML = "";

        const transfers = dailyEntry?.transfers || [];

        if (transfers.length === 0) {

            historyTransferBody.innerHTML =
                `<tr><td colspan="4">${ht("noTransfersForDate")}</td></tr>`;

            return;
        }

        transfers.forEach(function (transfer) {

            const row = document.createElement("tr");

            const fromText =
                transfer.from === "Car" ? ht("car") :
                transfer.from === "Home" ? ht("home") :
                transfer.from || "-";

            const toText =
                transfer.to === "Car" ? ht("car") :
                transfer.to === "Home" ? ht("home") :
                transfer.to || "-";

            const values = [

                transfer.stickerName || "Sticker",
                fromText,
                toText,
                Number(transfer.quantity) || 0

            ];

            values.forEach(function (value) {

                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);

            });

            historyTransferBody.appendChild(row);

        });
    }

    // ------------------------------------
    // DELETE ONE DATE (Firebase + this device)
    // ------------------------------------

    async function deleteHistoryDate(date) {

        if (!isAdmin) return;

        if (!navigator.onLine) {
            alert(t(
                "historyInternetDelete",
                "Internet is required to delete history."
            ));
            return;
        }

        if (!currentUser || !firebaseReady) return;

        const message =
            formatDisplayDate(date) + "\n" +
            t(
                "historyDeleteConfirm",
                "Delete all records of this date? This will permanently remove the entry and its transfers."
            );

        let confirmed;

        if (window.appDialog) {

            confirmed = await window.appDialog.confirm({
                title: t("historyDeleteTitle", "Delete history"),
                message: message,
                danger: true,
                okText: t("delete", "Delete")
            });

        } else {

            confirmed = confirm(message);
        }

        if (!confirmed) return;

        try {

            await db.collection("dailyEntries").doc(date).delete();

            // remove from this device too
            const entries = getLocalData(ENTRIES_CACHE, {});
            const pending = getLocalData(PENDING_CACHE, {});

            delete entries[date];
            delete pending[date];

            setLocalData(ENTRIES_CACHE, entries);
            setLocalData(PENDING_CACHE, pending);

            const records = getAllCachedRecords();

            loadHistoryFromRecords(records, currentStickers);
            renderAllDatesHistory(records);

            alert(t("historyDeleted", "History deleted successfully!"));

        } catch (error) {

            console.error("History Delete Error:", error);

            alert(t("historyDeleteError", "History could not be deleted."));
        }
    }

    // ------------------------------------
    // ALL DATES HISTORY
    // ------------------------------------

    function renderAllDatesHistory(records) {

        allDatesHistoryBody.innerHTML = "";

        const sortedRecords = [...records].sort(function (a, b) {

            return String(b.date || "").localeCompare(
                String(a.date || "")
            );

        });

        if (sortedRecords.length === 0) {

            allDatesHistoryBody.innerHTML =
                `<tr><td colspan="5">${ht("noDailyRecords")}</td></tr>`;

            return;
        }

        sortedRecords.forEach(function (record) {

            const totals = calculateTotals(record);

            const row = document.createElement("tr");

            const dateCell = document.createElement("td");
            dateCell.textContent = formatDisplayDate(record.date);

            const carCell = document.createElement("td");
            carCell.textContent = totals.car;

            const homeCell = document.createElement("td");
            homeCell.textContent = totals.home;

            const totalCell = document.createElement("td");
            totalCell.textContent = totals.total;

            const actionCell = document.createElement("td");

            const viewButton = document.createElement("button");

            viewButton.type = "button";
            viewButton.textContent = ht("view");

            viewButton.addEventListener("click", function () {

                historyDate.value = record.date;

                loadHistory();

                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });

            });

            actionCell.appendChild(viewButton);

            // Delete (trash icon) - only for the admin
            if (isAdmin) {

                const deleteButton = document.createElement("button");

                deleteButton.type = "button";
                deleteButton.className = "history-delete-btn";
                deleteButton.title = t("delete", "Delete");
                deleteButton.setAttribute(
                    "aria-label",
                    t("delete", "Delete") + " " + formatDisplayDate(record.date)
                );

                deleteButton.innerHTML =
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
                    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
                    'aria-hidden="true"><path d="M3 6h18"/>' +
                    '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>' +
                    '<path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' +
                    '<path d="M10 11v6M14 11v6"/></svg>';

                deleteButton.addEventListener("click", function () {
                    deleteHistoryDate(record.date);
                });

                actionCell.appendChild(deleteButton);
            }

            row.append(
                dateCell,
                carCell,
                homeCell,
                totalCell,
                actionCell
            );

            allDatesHistoryBody.appendChild(row);

        });
    }

    // ------------------------------------
    // LOAD SELECTED DATE
    // ------------------------------------

    function loadHistory() {

        const date = historyDate.value;

        if (!date) return;

        // Display local data immediately
        loadHistoryFromRecords(
            getAllCachedRecords(),
            currentStickers
        );

        if (!navigator.onLine) {

            historyMessage.textContent = ht("offlineHistory");
            return;
        }

        const pending = getLocalData(PENDING_CACHE, {});

        if (
            Object.prototype.hasOwnProperty.call(pending, date)
        ) {

            historyMessage.textContent = ht("waitingForSync");
            return;
        }

        if (!firebaseReady || !currentUser) return;

        loadSelectedDateFromFirebase(date);
    }

    // ------------------------------------
    // LOAD SELECTED DATE FROM FIREBASE
    // ------------------------------------

    async function loadSelectedDateFromFirebase(date) {

        try {

            const dailyDoc = await db
                .collection("dailyEntries")
                .doc(date)
                .get();

            const entries = getLocalData(ENTRIES_CACHE, {});

            if (dailyDoc.exists) {

                const dailyEntry = dailyDoc.data();

                entries[date] = {
                    ...dailyEntry,
                    date: dailyEntry.date || date
                };

            } else {

                delete entries[date];

            }

            setLocalData(ENTRIES_CACHE, entries);

            loadHistoryFromRecords(
                getAllCachedRecords(),
                currentStickers
            );

        } catch (error) {

            console.error("Selected History Error:", error);

            historyMessage.textContent = ht("onlineRefreshFailed");
        }
    }

    // ------------------------------------
    // REFRESH FIREBASE HISTORY
    // ------------------------------------

    async function refreshHistoryFromFirebase() {

        if (!currentUser || !navigator.onLine) return;
        if (refreshRunning) return;

        refreshRunning = true;

        try {

            historyMessage.textContent = ht("refreshingHistory");

            // Get sticker types
            const stickerSnapshot = await db
                .collection("stickers")
                .get();

            const stickers = [];

            stickerSnapshot.forEach(function (doc) {

                stickers.push({
                    id: doc.id,
                    ...doc.data()
                });

            });

            // Get all daily entries
            const dailySnapshot = await db
                .collection("dailyEntries")
                .get();

            const firebaseRecords = [];

            dailySnapshot.forEach(function (doc) {

                const data = doc.data();

                firebaseRecords.push({
                    ...data,
                    date: data.date || doc.id
                });

            });

            const pendingEntries = getLocalData(PENDING_CACHE, {});

            // Firebase is the source of truth: dates deleted there
            // are also removed from this device.
            const updatedEntries = {};

            firebaseRecords.forEach(function (record) {

                if (!pendingEntries[record.date]) {
                    updatedEntries[record.date] = record;
                }

            });

            // Preserve local pending records
            Object.keys(pendingEntries).forEach(function (date) {
                updatedEntries[date] = pendingEntries[date];
            });

            // Save caches
            setLocalData(STICKERS_CACHE, stickers);
            setLocalData(ENTRIES_CACHE, updatedEntries);

            currentStickers = stickers;

            const allRecords = Object.values(updatedEntries);

            loadHistoryFromRecords(allRecords, currentStickers);
            renderAllDatesHistory(allRecords);

            historyMessage.textContent = ht("historyRefreshed");

            console.log("Firebase History Refreshed");

        } catch (error) {

            console.error("Firebase History Error:", error);

            loadLocalHistory();

            historyMessage.textContent = ht("onlineRefreshFailed");

        } finally {

            refreshRunning = false;

        }
    }

    // ------------------------------------
    // FIREBASE AUTHENTICATION
    // ------------------------------------

    function initializeFirebaseAuth() {

        if (typeof firebase === "undefined") {

            console.warn("Firebase SDK unavailable. Using local history.");
            return;
        }

        if (typeof auth === "undefined" || typeof db === "undefined") {

            console.warn("Firebase configuration unavailable.");
            return;
        }

        try {

            auth.onAuthStateChanged(async function (user) {

                if (!user) return;

                currentUser = user;
                firebaseReady = true;
                isAdmin = user.uid === ADMIN_UID;

                // show the Delete buttons for the admin
                renderAllDatesHistory(getAllCachedRecords());

                if (navigator.onLine) {
                    await refreshHistoryFromFirebase();
                }

            });

        } catch (error) {

            console.error("Firebase Auth Error:", error);
            loadLocalHistory();

        }
    }

    // ------------------------------------
    // DATE CHANGE
    // ------------------------------------

    historyDate.addEventListener("change", function () {
        loadHistory();
    });

    // ------------------------------------
    // LANGUAGE CHANGE
    // ------------------------------------

    window.addEventListener("languageChanged", function () {

        const records = getAllCachedRecords();

        loadHistoryFromRecords(records, currentStickers);
        renderAllDatesHistory(records);

        if (!navigator.onLine) {
            historyMessage.textContent = ht("offlineHistory");
        }

    });

    // ------------------------------------
    // INITIAL LOAD
    // ------------------------------------

    loadLocalHistory();
    initializeFirebaseAuth();

    // ------------------------------------
    // INTERNET ON
    // ------------------------------------

    window.addEventListener("online", async function () {

        if (!firebaseReady || !currentUser) return;

        await refreshHistoryFromFirebase();

    });

    // ------------------------------------
    // INTERNET OFF
    // ------------------------------------

    window.addEventListener("offline", function () {

        loadLocalHistory();

        historyMessage.textContent = ht("offlineHistory");

    });

});