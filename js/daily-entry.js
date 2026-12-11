
const dailyStockBody = document.getElementById("dailyStockBody");
const entryDate = document.getElementById("entryDate");
const saveDailyEntry = document.getElementById("saveDailyEntry");

const transferSticker = document.getElementById("transferSticker");
const transferDirection = document.getElementById("transferDirection");
const transferQuantity = document.getElementById("transferQuantity");
const transferStockBtn = document.getElementById("transferStockBtn");
const transferHistoryBody = document.getElementById("transferHistoryBody");
const transferMessage = document.getElementById("transferMessage");

const stickersRef = db.collection("stickers");
const dailyEntriesRef = db.collection("dailyEntries");

const ADMIN_UID = "06kkbCDcGTZXyxOjuXoyvtzSXHz1";

// Local storage keys
const STICKERS_CACHE = "stickerDonation_stickers";
const ENTRIES_CACHE = "stickerDonation_entries";
const PENDING_CACHE = "stickerDonation_pending";

let allStickers = [];
let currentTransfers = [];
let currentUser = null;
let isAdmin = false;
let isSaving = false;

// ------------------------------------
// TRANSLATION HELPER
// ------------------------------------

function dt(key) {
    return window.getLanguageText
        ? window.getLanguageText(key)
        : key;
}

// ------------------------------------
// LOCAL STORAGE HELPERS
// ------------------------------------

function getLocalData(key, fallback = []) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch (error) {
        console.error("Local data error:", error);
        return fallback;
    }
}

function setLocalData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error("Local storage error:", error);
        return false;
    }
}

function getCachedEntry(date) {
    const entries = getLocalData(ENTRIES_CACHE, {});
    return entries[date] || null;
}

function cacheEntry(date, record) {
    const entries = getLocalData(ENTRIES_CACHE, {});
    entries[date] = record;
    return setLocalData(ENTRIES_CACHE, entries);
}

function addPendingEntry(date, record) {
    const pending = getLocalData(PENDING_CACHE, {});
    pending[date] = record;

    return setLocalData(PENDING_CACHE, pending);
}

function removePendingEntry(date) {
    const pending = getLocalData(PENDING_CACHE, {});
    delete pending[date];

    setLocalData(PENDING_CACHE, pending);
}

function hasPendingEntry(date) {
    const pending = getLocalData(PENDING_CACHE, {});
    return Object.prototype.hasOwnProperty.call(pending, date);
}

// ------------------------------------
// STATUS MESSAGE
// ------------------------------------

function updateSyncMessage(message, color = "") {
    if (!transferMessage) return;

    transferMessage.textContent = message;

    if (color) {
        transferMessage.style.color = color;
    }
}

function showPendingStatus() {
    const pending = getLocalData(PENDING_CACHE, {});
    const count = Object.keys(pending).length;

    if (!navigator.onLine) {
        updateSyncMessage(
            count > 0
                ? `${dt("offlineWaiting")} ${count} ${dt("syncingPending")}`
                : dt("offlineChanges"),
            "orange"
        );
    } else if (count > 0) {
        updateSyncMessage(
            `${count} ${dt("syncingPending")}`,
            "orange"
        );
    } else {
        updateSyncMessage(dt("allSynced"), "green");
    }
}

// ------------------------------------
// PERMISSIONS
// ------------------------------------

function applyPermissions() {
    if (isAdmin) {
        saveDailyEntry.style.display = "";
        transferStockBtn.style.display = "";
        return;
    }

    saveDailyEntry.style.display = "none";
    transferStockBtn.style.display = "none";

    document.querySelectorAll(
        "#dailyStockBody input[type='number']"
    ).forEach(function (input) {
        input.disabled = true;
    });

    transferSticker.disabled = true;
    transferDirection.disabled = true;
    transferQuantity.disabled = true;
}

// ------------------------------------
// TODAY'S DATE
// ------------------------------------

function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

entryDate.value = getTodayDate();

// ------------------------------------
// LOGIN INITIALIZATION
// ------------------------------------

auth.onAuthStateChanged(async function (user) {
    if (!user) return;

    currentUser = user;
    isAdmin = user.uid === ADMIN_UID;

    await loadStickers();

    applyPermissions();

    await loadSavedEntry();

    if (navigator.onLine && isAdmin) {
        await syncPendingEntries();
    }

    showPendingStatus();
});

// ------------------------------------
// LOAD STICKERS
// ------------------------------------

async function loadStickers() {
    try {
        if (!navigator.onLine) {
            throw new Error("Offline");
        }

        const snapshot = await stickersRef.get();

        allStickers = [];

        snapshot.forEach(function (doc) {
            allStickers.push({
                id: doc.id,
                ...doc.data()
            });
        });

        setLocalData(STICKERS_CACHE, allStickers);

    } catch (error) {
        console.log("Loading stickers from local cache.");

        allStickers = getLocalData(STICKERS_CACHE, []);
    }

    displayStickerRows();
    updateTransferDropdown();
}

// ------------------------------------
// DISPLAY STICKER ROWS
// ------------------------------------

function displayStickerRows() {
    dailyStockBody.innerHTML = "";

    if (allStickers.length === 0) {
        dailyStockBody.innerHTML =
            `<tr><td colspan="9">${dt("noStickersOffline")}</td></tr>`;
        return;
    }

    allStickers.forEach(function (sticker) {
        const row = document.createElement("tr");

        row.dataset.stickerId = sticker.id;
        row.dataset.stickerName = sticker.name;

        const nameCell = document.createElement("td");
        nameCell.textContent = sticker.name;
        row.appendChild(nameCell);

        const fields = [
            "carMorning",
            "carExtra",
            "carReturned",
            "carDonated",
            "homeMorning",
            "homeExtra",
            "homeReturned",
            "homeDonated"
        ];

        fields.forEach(function (field) {
            const cell = document.createElement("td");

            if (field.includes("Donated")) {
                const output = document.createElement("span");
                output.className = field;
                output.textContent = "0";
                cell.appendChild(output);
            } else {
                const input = document.createElement("input");

                input.type = "number";
                input.min = "0";
                input.step = "1";
                input.value = "0";
                input.className = field;

                input.addEventListener("input", function () {
                    if (isAdmin) calculateDonation(row);
                });

                if (!isAdmin) {
                    input.disabled = true;
                }

                cell.appendChild(input);
            }

            row.appendChild(cell);
        });

        dailyStockBody.appendChild(row);
    });
}

// ------------------------------------
// TRANSFER DROPDOWN
// ------------------------------------

function updateTransferDropdown() {
    const previousValue = transferSticker.value;

    transferSticker.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = dt("selectStickerOption");

    transferSticker.appendChild(defaultOption);

    allStickers.forEach(function (sticker) {
        const option = document.createElement("option");

        option.value = sticker.id;
        option.textContent = sticker.name;

        transferSticker.appendChild(option);
    });

    if (allStickers.some(item => item.id === previousValue)) {
        transferSticker.value = previousValue;
    }
}

// ------------------------------------
// INPUT VALUE
// ------------------------------------

function getValue(row, className) {
    const input = row.querySelector("." + className);
    return Number(input.value) || 0;
}

// ------------------------------------
// CALCULATE DONATION
// ------------------------------------

function calculateDonation(row) {
    const stickerId = row.dataset.stickerId;

    const carMorning = getValue(row, "carMorning");
    const carExtra = getValue(row, "carExtra");
    const carReturned = getValue(row, "carReturned");

    const homeMorning = getValue(row, "homeMorning");
    const homeExtra = getValue(row, "homeExtra");
    const homeReturned = getValue(row, "homeReturned");

    let carToHome = 0;
    let homeToCar = 0;

    currentTransfers.forEach(function (transfer) {
        if (transfer.stickerId !== stickerId) return;

        if (transfer.from === "Car") {
            carToHome += Number(transfer.quantity);
        } else {
            homeToCar += Number(transfer.quantity);
        }
    });

    const carDonated =
        carMorning + carExtra + homeToCar - carToHome - carReturned;

    const homeDonated =
        homeMorning + homeExtra + carToHome - homeToCar - homeReturned;

    row.querySelector(".carDonated").textContent = carDonated;
    row.querySelector(".homeDonated").textContent = homeDonated;
}

function calculateAllDonations() {
    document.querySelectorAll("#dailyStockBody tr[data-sticker-id]")
        .forEach(function (row) {
            calculateDonation(row);
        });
}

// ------------------------------------
// COLLECT DAILY ENTRIES
// ------------------------------------

function collectDailyEntries() {
    const entries = [];

    const rows = document.querySelectorAll(
        "#dailyStockBody tr[data-sticker-id]"
    );

    for (const row of rows) {
        const carMorning = getValue(row, "carMorning");
        const carExtra = getValue(row, "carExtra");
        const carReturned = getValue(row, "carReturned");

        const homeMorning = getValue(row, "homeMorning");
        const homeExtra = getValue(row, "homeExtra");
        const homeReturned = getValue(row, "homeReturned");

        const stickerId = row.dataset.stickerId;

        const values = [
            carMorning, carExtra, carReturned,
            homeMorning, homeExtra, homeReturned
        ];

        if (values.some(function (value) {
            return !Number.isInteger(value) || value < 0;
        })) {
            alert(dt("validNumbers"));
            return null;
        }

        let carToHome = 0;
        let homeToCar = 0;

        currentTransfers.forEach(function (transfer) {
            if (transfer.stickerId !== stickerId) return;

            if (transfer.from === "Car") {
                carToHome += Number(transfer.quantity);
            } else {
                homeToCar += Number(transfer.quantity);
            }
        });

        const carAvailable =
            carMorning + carExtra + homeToCar - carToHome;

        const homeAvailable =
            homeMorning + homeExtra + carToHome - homeToCar;

        if (carReturned > carAvailable) {
            alert(
                row.dataset.stickerName +
                ": " + dt("carReturnedError")
            );
            return null;
        }

        if (homeReturned > homeAvailable) {
            alert(
                row.dataset.stickerName +
                ": " + dt("homeReturnedError")
            );
            return null;
        }

        entries.push({
            stickerId: stickerId,
            stickerName: row.dataset.stickerName,

            carMorning: carMorning,
            carExtra: carExtra,
            carReturned: carReturned,
            carDonated: carAvailable - carReturned,

            homeMorning: homeMorning,
            homeExtra: homeExtra,
            homeReturned: homeReturned,
            homeDonated: homeAvailable - homeReturned
        });
    }

    return entries;
}

// ------------------------------------
// SAVE LOCALLY FIRST
// ------------------------------------

async function saveRecord(showMessage = true) {
    if (!isAdmin) {
        alert(dt("viewOnly"));
        return false;
    }

    if (!currentUser) {
        alert(dt("pleaseLogin"));
        return false;
    }

    if (isSaving) return false;

    const date = entryDate.value;

    if (!date) {
        alert(dt("pleaseSelectDate"));
        return false;
    }

    const entries = collectDailyEntries();

    if (entries === null) return false;

    const record = {
        date: date,
        stickers: entries,
        transfers: currentTransfers,
        updatedAt: new Date().toISOString()
    };

    // Save on this device first
    const localSaved = cacheEntry(date, record);

    if (!localSaved) {
        alert(dt("localSaveError"));
        return false;
    }

    // Add to pending sync queue
    if (!addPendingEntry(date, record)) {
        alert(dt("syncQueueError"));
        return false;
    }

    showPendingStatus();

    if (!navigator.onLine) {
        if (showMessage) {
            updateSyncMessage(dt("offlineSaved"), "orange");
        }

        return true;
    }

    isSaving = true;

    try {
        await syncPendingEntries();

        if (hasPendingEntry(date)) {
            if (showMessage) {
                updateSyncMessage(dt("localSavePending"), "orange");
            }
            return true;
        }

        if (showMessage) {
            updateSyncMessage(dt("savedSynced"), "green");
            alert(dt("entrySaved"));
        }

        return true;

    } catch (error) {
        console.error("Save error:", error);

        if (showMessage) {
            updateSyncMessage(dt("syncPendingMessage"), "orange");
        }

        return true;

    } finally {
        isSaving = false;
        showPendingStatus();
    }
}

// ------------------------------------
// SYNC PENDING ENTRIES WITH FIREBASE
// ------------------------------------

async function syncPendingEntries() {
    if (!currentUser || !isAdmin || !navigator.onLine) return;

    const pending = getLocalData(PENDING_CACHE, {});
    const dates = Object.keys(pending);

    if (dates.length === 0) {
        showPendingStatus();
        return;
    }

    updateSyncMessage(dt("syncing"), "orange");

    for (const date of dates) {
        const record = pending[date];

        try {
            await dailyEntriesRef.doc(date).set({
                date: record.date,
                stickers: record.stickers,
                transfers: record.transfers || [],
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            // Remove only if no newer local edit replaced it
            const latestPending = getLocalData(PENDING_CACHE, {});

            if (
                latestPending[date] &&
                latestPending[date].updatedAt === record.updatedAt
            ) {
                removePendingEntry(date);
            }

        } catch (error) {
            console.error("Sync failed for " + date, error);
        }
    }

    showPendingStatus();
}

// ------------------------------------
// SAVE BUTTON
// ------------------------------------

saveDailyEntry.addEventListener("click", async function () {
    if (!isAdmin) return;

    saveDailyEntry.disabled = true;

    try {
        await saveRecord(true);
    } finally {
        saveDailyEntry.disabled = false;
    }
});

// ------------------------------------
// TRANSFER STOCK
// ------------------------------------

transferStockBtn.addEventListener("click", async function () {
    if (!isAdmin) return;

    const stickerId = transferSticker.value;
    const direction = transferDirection.value;
    const quantity = Number(transferQuantity.value);

    if (!stickerId) {
        alert(dt("pleaseSelectSticker"));
        return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
        alert(dt("validQuantity"));
        return;
    }

    const sticker = allStickers.find(function (item) {
        return item.id === stickerId;
    });

    const row = document.querySelector(
        `#dailyStockBody tr[data-sticker-id="${stickerId}"]`
    );

    if (!sticker || !row) return;

    const carMorning = getValue(row, "carMorning");
    const carExtra = getValue(row, "carExtra");
    const carReturned = getValue(row, "carReturned");

    const homeMorning = getValue(row, "homeMorning");
    const homeExtra = getValue(row, "homeExtra");
    const homeReturned = getValue(row, "homeReturned");

    let carToHome = 0;
    let homeToCar = 0;

    currentTransfers.forEach(function (transfer) {
        if (transfer.stickerId !== stickerId) return;

        if (transfer.from === "Car") {
            carToHome += Number(transfer.quantity);
        } else {
            homeToCar += Number(transfer.quantity);
        }
    });

    const carAvailable =
        carMorning + carExtra - carReturned + homeToCar - carToHome;

    const homeAvailable =
        homeMorning + homeExtra - homeReturned + carToHome - homeToCar;

    const from = direction === "car-to-home" ? "Car" : "Home";
    const to = direction === "car-to-home" ? "Home" : "Car";

    const available = from === "Car" ? carAvailable : homeAvailable;

    if (quantity > available) {
        alert(`${dt("notEnoughStock")} ${from}.`);
        return;
    }

    currentTransfers.push({
        stickerId: stickerId,
        stickerName: sticker.name,
        from: from,
        to: to,
        quantity: quantity
    });

    const saved = await saveRecord(false);

    if (!saved) {
        currentTransfers.pop();
        calculateAllDonations();
        return;
    }

    transferQuantity.value = "";

    calculateAllDonations();
    displayTransferHistory();
    
    if (navigator.onLine) {
        updateSyncMessage(dt("transferSaved"), "green");
    } else {
        updateSyncMessage(dt("transferOffline"), "orange");
    }
});

// ------------------------------------
// TRANSFER HISTORY
// ------------------------------------

function displayTransferHistory() {
    transferHistoryBody.innerHTML = "";

    if (currentTransfers.length === 0) {
        transferHistoryBody.innerHTML =
            `<tr><td colspan="5">${dt("noTransfersYet")}</td></tr>`;
        return;
    }

    currentTransfers.forEach(function (transfer, index) {
        const row = document.createElement("tr");

        const fromText = transfer.from === "Car" ? dt("car") : dt("home");
        const toText = transfer.to === "Car" ? dt("car") : dt("home");

        const values = [
            transfer.stickerName,
            fromText,
            toText,
            transfer.quantity
        ];

        values.forEach(function (value) {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        if (isAdmin) {
            const cancelBtn = document.createElement("button");
            cancelBtn.textContent = dt("cancel");

            cancelBtn.addEventListener("click", async function () {
                if (!isAdmin) return;

                const removedTransfer = currentTransfers.splice(index, 1)[0];

                const saved = await saveRecord(false);

                if (!saved) {
                    currentTransfers.splice(index, 0, removedTransfer);
                }

                calculateAllDonations();
                displayTransferHistory();
            });

            actionCell.appendChild(cancelBtn);
        }

        row.appendChild(actionCell);
        transferHistoryBody.appendChild(row);
    });
}

// ------------------------------------
// DISPLAY RECORD ON PAGE
// ------------------------------------

function displayRecord(record) {
    currentTransfers = record.transfers || [];

    document.querySelectorAll(
        "#dailyStockBody input[type='number']"
    ).forEach(function (input) {
        input.value = 0;
    });

    const savedEntries = record.stickers || [];

    savedEntries.forEach(function (saved) {
        const row = Array.from(
            document.querySelectorAll(
                "#dailyStockBody tr[data-sticker-id]"
            )
        ).find(function (item) {
            return item.dataset.stickerId === saved.stickerId;
        });

        if (!row) return;

        row.querySelector(".carMorning").value = saved.carMorning || 0;
        row.querySelector(".carExtra").value = saved.carExtra || 0;
        row.querySelector(".carReturned").value = saved.carReturned || 0;

        row.querySelector(".homeMorning").value = saved.homeMorning || 0;
        row.querySelector(".homeExtra").value = saved.homeExtra || 0;
        row.querySelector(".homeReturned").value = saved.homeReturned || 0;
    });

    calculateAllDonations();
    displayTransferHistory();
}

// ------------------------------------
// LOAD SAVED ENTRY
// ------------------------------------

async function loadSavedEntry() {
    const date = entryDate.value;

    if (!date || !currentUser) return;

    // First show local cached record
    const cachedRecord = getCachedEntry(date);

    if (cachedRecord) {
        displayRecord(cachedRecord);
    } else {
        displayRecord({
            stickers: [],
            transfers: []
        });
    }

    // If this date has pending local changes, don't overwrite them
    if (hasPendingEntry(date)) {
        showPendingStatus();
        return;
    }

    // Try Firebase when online
    if (!navigator.onLine) {
        showPendingStatus();
        return;
    }

    try {
        const doc = await dailyEntriesRef.doc(date).get();

        if (doc.exists) {
            const record = doc.data();

            // Update local cache
            const localRecord = {
                date: record.date,
                stickers: record.stickers || [],
                transfers: record.transfers || [],
                updatedAt: record.updatedAt
                    ? record.updatedAt.toDate().toISOString()
                    : new Date().toISOString()
            };

            cacheEntry(date, localRecord);
            displayRecord(localRecord);

        } else if (!cachedRecord) {
            displayRecord({
                stickers: [],
                transfers: []
            });
        }

    } catch (error) {
        console.error("Firebase load error:", error);

        if (!cachedRecord) {
            updateSyncMessage(dt("couldNotLoad"), "orange");
        }
    }

    showPendingStatus();
}

// ------------------------------------
// DATE CHANGE
// ------------------------------------

entryDate.addEventListener("change", function () {
    loadSavedEntry();
});

// ------------------------------------
// LANGUAGE CHANGE
// ------------------------------------

window.addEventListener("languageChanged", function () {
    updateTransferDropdown();
    displayTransferHistory();

    // Update empty stock message without rebuilding existing input rows
    if (
        allStickers.length === 0 &&
        dailyStockBody.querySelectorAll("tr[data-sticker-id]").length === 0
    ) {
        dailyStockBody.innerHTML =
            `<tr><td colspan="9">${dt("noStickersOffline")}</td></tr>`;
    }

    showPendingStatus();
});

// ------------------------------------
// INTERNET CONNECTION EVENTS
// ------------------------------------

window.addEventListener("online", async function () {
    updateSyncMessage(dt("syncing"), "orange");

    if (isAdmin) {
        await syncPendingEntries();
    }

    await loadSavedEntry();

    showPendingStatus();
});

window.addEventListener("offline", function () {
    showPendingStatus();
});
