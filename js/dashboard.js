document.addEventListener("DOMContentLoaded", function () {

    // --------------------------------
    // HTML ELEMENTS
    // --------------------------------

    const totalStickerTypes = document.getElementById("totalStickerTypes");
    const todayDonation = document.getElementById("todayDonation");
    const carDonation = document.getElementById("carDonation");
    const homeDonation = document.getElementById("homeDonation");

    const summaryCar = document.getElementById("summaryCar");
    const summaryHome = document.getElementById("summaryHome");
    const summaryTotal = document.getElementById("summaryTotal");

    const carProgress = document.getElementById("carProgress");
    const homeProgress = document.getElementById("homeProgress");

    const recentActivityList = document.getElementById("recentActivityList");

    // --------------------------------
    // LOCAL STORAGE KEYS
    // --------------------------------

    const STICKERS_CACHE = "stickerDonation_stickers";
    const ENTRIES_CACHE = "stickerDonation_entries";
    const PENDING_CACHE = "stickerDonation_pending";
    const LANGUAGE_KEY = "stickerDonation_language";

    let currentUser = null;
    let firebaseReady = false;
    let refreshRunning = false;
    let lastTotal = 0;

    // --------------------------------
    // TRANSLATION HELPER
    // (falls back to English if a key is missing)
    // --------------------------------

    function t(key, fallback) {

        const value = window.getLanguageText
            ? window.getLanguageText(key)
            : key;

        return value === key ? fallback : value;
    }

    // --------------------------------
    // PAGE LOADER
    // --------------------------------

    function hidePageLoader() {

        const loader = document.getElementById("pageLoader");

        if (!loader) return;

        loader.classList.add("hide");

        setTimeout(function () {
            loader.style.display = "none";
        }, 400);

    }

    // --------------------------------
    // TODAY DATE
    // --------------------------------

    function getTodayDate() {

        const now = new Date();

        return [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0")
        ].join("-");

    }

    const todayDate = getTodayDate();

    // --------------------------------
    // LOCAL STORAGE HELPERS
    // --------------------------------

    function getLocalData(key, fallback) {

        try {

            const data = localStorage.getItem(key);

            return data ? JSON.parse(data) : fallback;

        } catch (error) {

            console.error("Local Storage Read Error:", error);

            return fallback;

        }

    }

    function setLocalData(key, data) {

        try {

            localStorage.setItem(key, JSON.stringify(data));

            return true;

        } catch (error) {

            console.error("Local Storage Save Error:", error);

            return false;

        }

    }

    function getLocalRecords() {

        const entries = getLocalData(ENTRIES_CACHE, {});
        const pending = getLocalData(PENDING_CACHE, {});

        return Object.values({
            ...entries,
            ...pending
        });
    }

    // --------------------------------
    // SYNC STATUS
    // --------------------------------

    function showSyncStatus() {

        let status = document.getElementById("dashboardSyncStatus");

        if (!status) {

            status = document.createElement("p");

            status.id = "dashboardSyncStatus";

            status.style.margin = "10px 0";
            status.style.fontSize = "13px";
            status.style.fontWeight = "600";

            const content = document.querySelector(".section-heading");

            if (content) {
                content.appendChild(status);
            }

        }

        const pending = getLocalData(PENDING_CACHE, {});

        const pendingCount = Object.keys(pending).length;

        if (!navigator.onLine) {

            status.textContent =
                "● " + t("syncOffline", "Offline - Showing saved data");
            status.style.color = "#d97706";

        } else if (pendingCount > 0) {

            status.textContent =
                "● " + pendingCount + " " +
                t("changesWaiting", "change(s) waiting to sync.");

            status.style.color = "#d97706";

        } else {

            status.textContent =
                "● " + t("syncOnline", "Online - Data synced");
            status.style.color = "#16a34a";

        }

    }

    // --------------------------------
    // CALCULATE DONATIONS
    // --------------------------------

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

    // --------------------------------
    // ANIMATED NUMBER COUNTER
    // --------------------------------

    function animateCounter(element, target) {

        if (!element) return;

        target = Number(target) || 0;

        const duration = 1000;
        const startTime = performance.now();

        function updateCounter(currentTime) {

            const progress = Math.min(
                (currentTime - startTime) / duration,
                1
            );

            const easedProgress =
                1 - Math.pow(1 - progress, 3);

            const currentValue = Math.floor(
                target * easedProgress
            );

            element.textContent = currentValue;

            if (progress < 1) {

                requestAnimationFrame(updateCounter);

            } else {

                element.textContent = target;

            }

        }

        requestAnimationFrame(updateCounter);

    }

    // --------------------------------
    // DISPLAY SUMMARY
    // --------------------------------

    function showTotalText() {

        if (summaryTotal) {
            summaryTotal.textContent =
                lastTotal + " " + t("stickersCount", "Stickers");
        }
    }

    function displaySummary(stickerCount, record) {

        const totals = calculateTotals(record);

        lastTotal = totals.total;

        animateCounter(totalStickerTypes, stickerCount);
        animateCounter(todayDonation, totals.total);
        animateCounter(carDonation, totals.car);
        animateCounter(homeDonation, totals.home);

        if (summaryCar) {
            summaryCar.textContent = totals.car;
        }

        if (summaryHome) {
            summaryHome.textContent = totals.home;
        }

        showTotalText();

        if (carProgress && homeProgress) {

            carProgress.style.width = "0%";
            homeProgress.style.width = "0%";

            requestAnimationFrame(function () {

                requestAnimationFrame(function () {

                    if (totals.total > 0) {

                        carProgress.style.width =
                            (totals.car / totals.total * 100) + "%";

                        homeProgress.style.width =
                            (totals.home / totals.total * 100) + "%";

                    }

                });

            });

        }

    }

    // --------------------------------
    // RECENT ACTIVITIES
    // --------------------------------

    function formatActivityDate(dateText) {

        const date = new Date(dateText + "T00:00:00");

        if (isNaN(date.getTime())) return dateText || "-";

        const language = localStorage.getItem(LANGUAGE_KEY) || "en";

        return date.toLocaleDateString(
            language === "gu" ? "gu-IN" : "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );
    }

    function displayRecentActivities(records) {

        if (!recentActivityList) return;

        recentActivityList.innerHTML = "";

        const latestRecords = [...records]
            .sort(function (a, b) {

                return String(b.date || "").localeCompare(
                    String(a.date || "")
                );

            })
            .slice(0, 5);

        if (latestRecords.length === 0) {

            const empty = document.createElement("div");
            empty.className = "empty-state";

            const icon = document.createElement("div");
            icon.className = "empty-icon";
            icon.textContent = "▤";

            const title = document.createElement("h4");
            title.textContent = t("noActivityTitle", "No Activity Yet");

            const text = document.createElement("p");
            text.textContent = t(
                "noActivityText",
                "Your daily donation records will appear here."
            );

            empty.append(icon, title, text);
            recentActivityList.appendChild(empty);

            return;

        }

        latestRecords.forEach(function (record) {

            const totals = calculateTotals(record);

            const item = document.createElement("div");
            item.className = "activity-item";

            const date = document.createElement("div");
            date.className = "activity-date";
            date.textContent = formatActivityDate(record.date);

            const details = document.createElement("div");
            details.className = "activity-details";

            const carText = document.createElement("span");
            carText.textContent = t("car", "Car") + ": " + totals.car;

            const homeText = document.createElement("span");
            homeText.textContent = t("home", "Home") + ": " + totals.home;

            details.append(carText, homeText);

            const amount = document.createElement("strong");
            amount.className = "activity-total";
            amount.textContent =
                totals.total + " " + t("stickersCount", "Stickers");

            item.append(date, details, amount);

            recentActivityList.appendChild(item);

        });

    }

    // --------------------------------
    // DISPLAY ALL DATA
    // --------------------------------

    function displayDashboardData(stickers, records) {

        const todayRecord = records.find(function (record) {

            return record.date === todayDate;

        });

        displaySummary(
            stickers.length,
            todayRecord || { stickers: [] }
        );

        displayRecentActivities(records);

        showSyncStatus();

    }

    // --------------------------------
    // LOAD LOCAL DATA
    // --------------------------------

    function loadLocalDashboard() {

        const stickers = getLocalData(STICKERS_CACHE, []);

        displayDashboardData(stickers, getLocalRecords());

        hidePageLoader();

        console.log("Dashboard loaded from Local Storage");

    }

    // --------------------------------
    // LOAD FIREBASE DATA
    // --------------------------------

    async function loadFirebaseDashboard() {

        if (!navigator.onLine || typeof db === "undefined" || !db) return;

        if (refreshRunning) return;

        refreshRunning = true;

        try {

            // Load sticker types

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

            // Load daily entries

            const entriesSnapshot = await db
                .collection("dailyEntries")
                .get();

            const firebaseRecords = [];

            entriesSnapshot.forEach(function (doc) {

                const record = doc.data();

                firebaseRecords.push({
                    ...record,
                    date: record.date || doc.id
                });

            });

            // Existing local data

            const cachedEntries = getLocalData(ENTRIES_CACHE, {});

            const pendingEntries = getLocalData(PENDING_CACHE, {});

            // Merge Firebase data with local data

            const updatedEntries = {
                ...cachedEntries
            };

            firebaseRecords.forEach(function (record) {

                if (!pendingEntries[record.date]) {

                    updatedEntries[record.date] = record;

                }

            });

            // Preserve pending local entries

            Object.keys(pendingEntries).forEach(function (date) {

                updatedEntries[date] = pendingEntries[date];

            });

            // Save local cache

            const stickerSaved = setLocalData(
                STICKERS_CACHE,
                stickers
            );

            const entriesSaved = setLocalData(
                ENTRIES_CACHE,
                updatedEntries
            );

            if (!stickerSaved || !entriesSaved) {

                console.warn(
                    "Some dashboard cache data could not be saved."
                );

            }

            // Display updated data

            displayDashboardData(
                stickers,
                Object.values(updatedEntries)
            );

            hidePageLoader();

            console.log("Firebase Dashboard Data Loaded");

        } finally {

            refreshRunning = false;

        }

    }

    // --------------------------------
    // INITIALIZE DASHBOARD
    // --------------------------------

    loadLocalDashboard();

    // --------------------------------
    // FIREBASE AUTHENTICATION
    // --------------------------------

    function initializeFirebaseAuth() {

        if (typeof firebase === "undefined") {

            console.warn("Firebase SDK unavailable. Using local data.");

            hidePageLoader();

            return;

        }

        if (typeof auth === "undefined" || typeof db === "undefined") {

            console.warn("Firebase configuration unavailable.");

            hidePageLoader();

            return;

        }

        try {

            auth.onAuthStateChanged(async function (user) {

                if (!user) {

                    hidePageLoader();

                    return;

                }

                currentUser = user;

                firebaseReady = true;

                if (navigator.onLine) {

                    try {

                        await loadFirebaseDashboard();

                    } catch (error) {

                        console.error("Firebase Dashboard Error:", error);

                        loadLocalDashboard();

                    }

                } else {

                    loadLocalDashboard();

                }

            });

        } catch (error) {

            console.error("Firebase Auth Error:", error);

            loadLocalDashboard();

        }

    }

    initializeFirebaseAuth();

    // --------------------------------
    // LANGUAGE CHANGE
    // (only texts are redrawn, numbers do not animate again)
    // --------------------------------

    window.addEventListener("languageChanged", function () {

        displayRecentActivities(getLocalRecords());

        showTotalText();

        showSyncStatus();

    });

    // --------------------------------
    // INTERNET ON
    // --------------------------------

    window.addEventListener("online", async function () {

        showSyncStatus();

        if (!firebaseReady || !currentUser) return;

        try {

            await loadFirebaseDashboard();

        } catch (error) {

            console.error("Online Dashboard Refresh Error:", error);

            loadLocalDashboard();

        }

    });

    // --------------------------------
    // INTERNET OFF
    // --------------------------------

    window.addEventListener("offline", function () {

        console.log("Internet Disconnected");

        loadLocalDashboard();

        showSyncStatus();

    });

});