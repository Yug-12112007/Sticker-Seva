document.addEventListener("DOMContentLoaded", function () {

    const stickerContainer = document.getElementById("stickerContainer");
    const stickerName = document.getElementById("stickerName");
    const stickerImage = document.getElementById("stickerImage");
    const imagePreview = document.getElementById("imagePreview");
    const saveStickerBtn = document.getElementById("saveStickerBtn");
    const addStickerBtn = document.getElementById("addStickerBtn");
    const stickerForm = document.querySelector(".sticker-form");

    const ADMIN_UID = "06kkbCDcGTZXyxOjuXoyvtzSXHz1";
    const STICKERS_CACHE = "stickerDonation_stickers";

    let selectedImage = null;
    let currentUser = null;
    let isAdmin = false;
    let firebaseReady = false;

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
    // POPUP HELPERS (fall back to browser boxes if dialog.js is missing)
    // --------------------------------

    function askText(message, value) {

        if (window.appDialog) {
            return window.appDialog.prompt({
                message: message,
                defaultValue: value
            });
        }

        return Promise.resolve(prompt(message, value));
    }

    function askConfirm(message) {

        if (window.appDialog) {
            return window.appDialog.confirm({
                message: message,
                danger: true,
                okText: t("delete", "Delete")
            });
        }

        return Promise.resolve(confirm(message));
    }

    // --------------------------------
    // ADD STICKER FORM (open / close)
    // --------------------------------

    function setFormOpen(open) {

        if (!stickerForm) return;

        stickerForm.classList.toggle("is-open", open);

        if (addStickerBtn) {
            addStickerBtn.setAttribute("aria-expanded", open ? "true" : "false");
        }
    }

    if (addStickerBtn && stickerForm) {

        addStickerBtn.setAttribute("aria-expanded", "false");

        addStickerBtn.addEventListener("click", function () {

            const willOpen = !stickerForm.classList.contains("is-open");

            setFormOpen(willOpen);

            if (willOpen) {

                stickerForm.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

                if (stickerName) {
                    stickerName.focus({ preventScroll: true });
                }
            }
        });
    }

    // --------------------------------
    // LOCAL STORAGE
    // --------------------------------

    function getLocalStickers() {
        try {
            const data = localStorage.getItem(STICKERS_CACHE);
            const stickers = data ? JSON.parse(data) : [];

            return Array.isArray(stickers) ? stickers : [];

        } catch (error) {
            console.error("Local Sticker Error:", error);
            return [];
        }
    }

    function saveLocalStickers(stickers) {
        try {
            localStorage.setItem(
                STICKERS_CACHE,
                JSON.stringify(stickers)
            );
            return true;

        } catch (error) {
            console.error("Cache Save Error:", error);
            return false;
        }
    }

    // --------------------------------
    // PERMISSIONS
    // --------------------------------

    function updatePermissions() {

        if (addStickerBtn) {
            addStickerBtn.style.display = isAdmin ? "" : "none";
        }

        if (stickerForm) {
            stickerForm.style.display = isAdmin ? "" : "none";
        }
    }

    // --------------------------------
    // DISPLAY STICKERS
    // --------------------------------

    function displayStickerCards(stickers) {

        if (!stickerContainer) return;

        stickerContainer.replaceChildren();

        if (!Array.isArray(stickers) || stickers.length === 0) {

            const message = document.createElement("p");
            message.textContent = t("noStickers", "No stickers added yet.");

            stickerContainer.appendChild(message);
            return;
        }

        stickers.forEach(function (sticker) {

            const card = document.createElement("div");
            card.className = "sticker-card";

            const img = document.createElement("img");
            img.src = sticker.imageData || "";
            img.alt = sticker.name || "Sticker";

            const heading = document.createElement("h3");
            heading.textContent = sticker.name || "Sticker";

            card.append(img, heading);

            if (isAdmin) {

                const editBtn = document.createElement("button");
                editBtn.type = "button";
                editBtn.textContent = t("edit", "Edit");

                editBtn.addEventListener("click", async function () {

                    if (!navigator.onLine) {
                        alert(t("stickerInternetEdit", "Internet is required to edit stickers."));
                        return;
                    }

                    const newName = await askText(
                        t("stickerEditPrompt", "Enter new sticker name:"),
                        sticker.name
                    );

                    if (!newName || !newName.trim()) return;

                    try {

                        await db.collection("stickers")
                            .doc(sticker.id)
                            .update({
                                name: newName.trim()
                            });

                        const updated = getLocalStickers();

                        const index = updated.findIndex(
                            item => item.id === sticker.id
                        );

                        if (index !== -1) {
                            updated[index].name = newName.trim();
                            saveLocalStickers(updated);
                        }

                        displayStickerCards(getLocalStickers());

                        alert(t("stickerUpdated", "Sticker updated successfully!"));

                    } catch (error) {
                        console.error("Edit Error:", error);
                        alert(t("stickerUpdateError", "Sticker could not be updated."));
                    }
                });

                const deleteBtn = document.createElement("button");
                deleteBtn.type = "button";
                deleteBtn.textContent = t("delete", "Delete");

                deleteBtn.addEventListener("click", async function () {

                    if (!navigator.onLine) {
                        alert(t("stickerInternetDelete", "Internet is required to delete stickers."));
                        return;
                    }

                    const sure = await askConfirm(
                        t("stickerDeleteConfirm", "Are you sure you want to delete this sticker?")
                    );

                    if (!sure) return;

                    try {

                        await db.collection("stickers")
                            .doc(sticker.id)
                            .delete();

                        const updated = getLocalStickers().filter(
                            item => item.id !== sticker.id
                        );

                        saveLocalStickers(updated);
                        displayStickerCards(updated);

                        alert(t("stickerDeleted", "Sticker deleted successfully!"));

                    } catch (error) {
                        console.error("Delete Error:", error);
                        alert(t("stickerDeleteError", "Sticker could not be deleted."));
                    }
                });

                card.append(editBtn, deleteBtn);
            }

            stickerContainer.appendChild(card);
        });

        console.log("Sticker cards displayed:", stickers.length);
    }

    // --------------------------------
    // LOAD LOCAL DATA FIRST
    // --------------------------------

    function loadLocalStickers() {

        const stickers = getLocalStickers();

        displayStickerCards(stickers);

        console.log("Local sticker count:", stickers.length);
    }

    // --------------------------------
    // LOAD FIREBASE DATA
    // --------------------------------

    async function displayStickers() {

        // Always display local data first
        loadLocalStickers();

        if (!navigator.onLine || !currentUser || !firebaseReady) {
            return;
        }

        try {

            const snapshot = await db.collection("stickers").get();

            const stickers = [];

            snapshot.forEach(function (doc) {
                stickers.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            saveLocalStickers(stickers);

            displayStickerCards(stickers);

            console.log("Firebase stickers loaded:", stickers.length);

        } catch (error) {

            console.error("Firebase Sticker Error:", error);

            loadLocalStickers();
        }
    }

    // --------------------------------
    // IMAGE PREVIEW
    // --------------------------------

    if (stickerImage) {

        stickerImage.addEventListener("change", function () {

            if (!isAdmin) return;

            const file = stickerImage.files[0];

            if (!file) return;

            if (file.type !== "image/jpeg") {
                alert(t("stickerJpgOnly", "Please select JPG image only."));
                stickerImage.value = "";
                selectedImage = null;

                if (imagePreview) {
                    imagePreview.style.display = "none";
                }

                return;
            }

            if (file.size > 600 * 1024) {
                alert(t("stickerImageTooBig", "Image size must be less than 600 KB."));
                stickerImage.value = "";
                selectedImage = null;

                if (imagePreview) {
                    imagePreview.style.display = "none";
                }

                return;
            }

            selectedImage = file;

            if (imagePreview) {
                imagePreview.src = URL.createObjectURL(file);
                imagePreview.style.display = "block";
            }
        });
    }

    // --------------------------------
    // ADD NEW STICKER
    // --------------------------------

    function resetSaveButton() {
        saveStickerBtn.disabled = false;
        saveStickerBtn.textContent = t("saveSticker", "Save Sticker");
    }

    if (saveStickerBtn) {

        saveStickerBtn.addEventListener("click", async function () {

            if (!isAdmin) {
                alert(t("viewOnly", "You have View Only permission."));
                return;
            }

            if (!currentUser) {
                alert(t("pleaseLogin", "Please login first."));
                return;
            }

            if (!navigator.onLine) {
                alert(t("stickerInternetAdd", "Internet connection is required to add a new sticker."));
                return;
            }

            const name = stickerName.value.trim();

            if (!name) {
                alert(t("stickerEnterName", "Please enter sticker name."));
                return;
            }

            if (!selectedImage) {
                alert(t("stickerSelectPhoto", "Please select a JPG photo."));
                return;
            }

            saveStickerBtn.disabled = true;
            saveStickerBtn.textContent = t("stickerSaving", "Saving...");

            try {

                const reader = new FileReader();

                reader.onload = async function () {

                    try {

                        const stickerData = {
                            name: name,
                            imageData: reader.result,
                            createdAt: firebase.firestore.FieldValue.serverTimestamp()
                        };

                        const docRef = await db.collection("stickers")
                            .add(stickerData);

                        const stickers = getLocalStickers();

                        stickers.push({
                            id: docRef.id,
                            name: name,
                            imageData: reader.result
                        });

                        saveLocalStickers(stickers);

                        stickerName.value = "";
                        stickerImage.value = "";
                        selectedImage = null;

                        if (imagePreview) {
                            imagePreview.src = "";
                            imagePreview.style.display = "none";
                        }

                        displayStickerCards(stickers);

                        // Close the form after a successful save
                        setFormOpen(false);

                        alert(t("stickerSaved", "Sticker saved successfully!"));

                    } catch (error) {

                        console.error("Save Sticker Error:", error);
                        alert(t("stickerSaveError", "Sticker could not be saved."));

                    } finally {

                        resetSaveButton();
                    }
                };

                reader.onerror = function () {

                    alert(t("stickerImageReadError", "Image could not be read."));

                    resetSaveButton();
                };

                reader.readAsDataURL(selectedImage);

            } catch (error) {

                console.error(error);

                alert(t("somethingWrong", "Something went wrong."));

                resetSaveButton();
            }
        });
    }

    // --------------------------------
    // INITIALIZE
    // --------------------------------

    // Render cached stickers immediately, without waiting for Firebase Auth.
    loadLocalStickers();

    // --------------------------------
    // FIREBASE AUTH
    // --------------------------------

    if (
        typeof firebase !== "undefined" &&
        typeof auth !== "undefined" &&
        typeof db !== "undefined"
    ) {

        try {

            auth.onAuthStateChanged(function (user) {

                currentUser = user;
                isAdmin = !!user && user.uid === ADMIN_UID;
                firebaseReady = !!user;

                updatePermissions();

                // Render again with correct permissions
                loadLocalStickers();

                if (user && navigator.onLine) {
                    displayStickers();
                }
            });

        } catch (error) {
            console.error("Firebase Auth Error:", error);
        }
    }

    // --------------------------------
    // LANGUAGE CHANGE
    // --------------------------------

    window.addEventListener("languageChanged", function () {

        // Re-draw the cards so Edit / Delete buttons change language
        displayStickerCards(getLocalStickers());

        if (saveStickerBtn && !saveStickerBtn.disabled) {
            saveStickerBtn.textContent = t("saveSticker", "Save Sticker");
        }
    });

    // --------------------------------
    // ONLINE / OFFLINE
    // --------------------------------

    window.addEventListener("online", function () {

        if (currentUser && firebaseReady) {
            displayStickers();
        }
    });

    window.addEventListener("offline", function () {

        loadLocalStickers();

        console.log("Offline: Cached stickers displayed.");
    });

});