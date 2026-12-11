// =====================================================
// STICKER SEVA - PROFESSIONAL DIALOGS
// Replaces the browser's "127.0.0.1 says ..." boxes with
// clean popups, on every page that includes this file.
//
//  - alert()           -> nice message popup (works automatically)
//  - Logout button     -> nice "Are you sure?" popup (works automatically)
//  - appDialog.confirm / appDialog.prompt -> for confirm / text input
//    (used by stickers.js for Delete and Edit)
// =====================================================

(function () {

    "use strict";

    // -------------------------------------------------
    // TEXTS (English / Gujarati)
    // -------------------------------------------------

    const TEXTS = {
        en: {
            ok: "OK",
            cancel: "Cancel",
            success: "Success",
            error: "Error",
            notice: "Notice",
            confirmTitle: "Please confirm",
            inputTitle: "Enter details",
            logout: "Logout",
            logoutConfirm: "Are you sure you want to logout?"
        },
        gu: {
            ok: "ઠીક છે",
            cancel: "રદ કરો",
            success: "સફળ",
            error: "ભૂલ",
            notice: "સૂચના",
            confirmTitle: "કૃપા કરીને ખાતરી કરો",
            inputTitle: "વિગત દાખલ કરો",
            logout: "લૉગઆઉટ",
            logoutConfirm: "શું તમે લૉગઆઉટ કરવા માંગો છો?"
        }
    };

    function tr(key) {

        let language = "en";

        try {
            language = localStorage.getItem("stickerDonation_language") || "en";
        } catch (error) { }

        return (TEXTS[language] || TEXTS.en)[key] || TEXTS.en[key] || key;
    }

    // -------------------------------------------------
    // ICONS
    // -------------------------------------------------

    function svg(inner) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
            'aria-hidden="true">' + inner + '</svg>';
    }

    const ICONS = {
        success: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
        error: svg('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>'),
        warning: svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>'),
        question: svg('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>')
    };

    // -------------------------------------------------
    // STYLES (added once)
    // -------------------------------------------------

    function addStyles() {

        if (document.getElementById("appDialogStyles")) return;

        const style = document.createElement("style");
        style.id = "appDialogStyles";

        style.textContent = `
html.app-dlg-open { overflow: hidden; }

.app-dlg-overlay {
    position: fixed;
    inset: 0;
    z-index: 100000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(16, 24, 40, 0.45);
    -webkit-backdrop-filter: blur(3px);
    backdrop-filter: blur(3px);
    animation: appDlgFade 0.15s ease;
}

.app-dlg-overlay.closing {
    opacity: 0;
    transition: opacity 0.12s ease;
}

.app-dlg {
    width: 100%;
    max-width: 380px;
    padding: 26px 22px 20px;
    border-radius: 18px;
    background: #ffffff;
    color: #1f2937;
    text-align: center;
    box-shadow: 0 20px 50px rgba(16, 24, 40, 0.25);
    animation: appDlgPop 0.18s ease;
}

.app-dlg .app-dlg-icon {
    width: 54px;
    height: 54px;
    margin: 0 auto 14px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #fff0e4;
    color: #f07824;
}

.app-dlg .app-dlg-icon svg { width: 28px; height: 28px; }

.app-dlg-success .app-dlg-icon { background: #e5f8ef; color: #16a36a; }
.app-dlg-error .app-dlg-icon,
.app-dlg-danger .app-dlg-icon { background: #feecec; color: #e54848; }

.app-dlg .app-dlg-title {
    margin: 0 0 8px;
    font-size: 18px;
    font-weight: 700;
    line-height: 1.3;
    color: #1f2937;
}

.app-dlg .app-dlg-text {
    margin: 0;
    font-size: 14px;
    line-height: 1.6;
    color: #667085;
    white-space: pre-line;
    overflow-wrap: anywhere;
}

.app-dlg .app-dlg-input {
    display: block;
    width: 100%;
    margin-top: 14px;
    padding: 12px 14px;
    border: 1px solid #dce1e6;
    border-radius: 10px;
    background: #fafafa;
    color: #1f2937;
    font-size: 16px;
    outline: none;
}

.app-dlg .app-dlg-input:focus {
    border-color: #f07824;
    background: #ffffff;
    box-shadow: 0 0 0 3px rgba(240, 120, 36, 0.12);
}

.app-dlg .app-dlg-actions {
    display: flex;
    gap: 10px;
    margin-top: 22px;
}

.app-dlg .app-dlg-actions button {
    flex: 1;
    min-height: 44px;
    padding: 10px 14px;
    border: 1px solid transparent;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s ease, transform 0.1s ease;
}

.app-dlg .app-dlg-actions button:active { transform: scale(0.98); }

.app-dlg .app-dlg-ok { background: #f07824; color: #ffffff; }
.app-dlg .app-dlg-ok:hover { background: #d95d0c; }
.app-dlg-danger .app-dlg-ok { background: #e54848; }
.app-dlg-danger .app-dlg-ok:hover { background: #c83232; }

.app-dlg .app-dlg-cancel {
    background: #f1f3f5;
    color: #46515c;
    border-color: #e4e7eb;
}

.app-dlg .app-dlg-cancel:hover { background: #e5e8eb; }

html[data-theme="dark"] .app-dlg {
    background: #252a31;
    color: #f1f1f1;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
}

html[data-theme="dark"] .app-dlg .app-dlg-title { color: #ffffff; }
html[data-theme="dark"] .app-dlg .app-dlg-text { color: #aab2bd; }

html[data-theme="dark"] .app-dlg .app-dlg-input {
    background: #202329;
    color: #ffffff;
    border-color: #454b55;
}

html[data-theme="dark"] .app-dlg .app-dlg-cancel {
    background: #343a43;
    color: #ffffff;
    border-color: #454b55;
}

html[data-theme="dark"] .app-dlg .app-dlg-icon { background: #493020; }
html[data-theme="dark"] .app-dlg-success .app-dlg-icon { background: #20372a; }
html[data-theme="dark"] .app-dlg-error .app-dlg-icon,
html[data-theme="dark"] .app-dlg-danger .app-dlg-icon { background: #642d32; }

@keyframes appDlgFade { from { opacity: 0; } to { opacity: 1; } }

@keyframes appDlgPop {
    from { opacity: 0; transform: translateY(10px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
}

/* Phone: popup slides from the bottom, buttons are easy to tap */
@media (max-width: 480px) {

    .app-dlg-overlay {
        align-items: flex-end;
        padding: 12px 12px calc(12px + env(safe-area-inset-bottom, 0px));
    }

    .app-dlg { max-width: none; }
}

@media (prefers-reduced-motion: reduce) {
    .app-dlg, .app-dlg-overlay { animation: none; }
}
`;

        document.head.appendChild(style);
    }

    // -------------------------------------------------
    // CORE: show one dialog (dialogs wait for each other)
    // -------------------------------------------------

    let chain = Promise.resolve();

    function open(config) {

        const result = chain.then(function () {
            return new Promise(function (resolve) {
                render(config, resolve);
            });
        });

        chain = result.catch(function () { });

        return result;
    }

    function render(config, resolve) {

        addStyles();

        const previousFocus = document.activeElement;

        const type = config.type;               // alert | confirm | prompt
        const icon = config.icon || "warning";  // success | error | warning | question

        const overlay = document.createElement("div");
        overlay.className = "app-dlg-overlay";

        const box = document.createElement("div");
        box.className = "app-dlg app-dlg-" + icon +
            (config.danger ? " app-dlg-danger" : "");
        box.setAttribute("role", type === "alert" ? "alertdialog" : "dialog");
        box.setAttribute("aria-modal", "true");

        const iconBox = document.createElement("div");
        iconBox.className = "app-dlg-icon";
        iconBox.innerHTML = ICONS[icon] || ICONS.warning;

        const title = document.createElement("h3");
        title.className = "app-dlg-title";
        title.id = "appDlgTitle";
        title.textContent = config.title;

        const text = document.createElement("p");
        text.className = "app-dlg-text";
        text.id = "appDlgText";
        text.textContent = config.message || "";

        box.setAttribute("aria-labelledby", "appDlgTitle");
        box.setAttribute("aria-describedby", "appDlgText");

        box.append(iconBox, title);

        if (config.message) box.appendChild(text);

        let input = null;

        if (type === "prompt") {
            input = document.createElement("input");
            input.type = "text";
            input.className = "app-dlg-input";
            input.value = config.defaultValue || "";
            input.placeholder = config.placeholder || "";
            box.appendChild(input);
        }

        const actions = document.createElement("div");
        actions.className = "app-dlg-actions";

        let cancelBtn = null;

        if (type !== "alert") {
            cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "app-dlg-cancel";
            cancelBtn.textContent = config.cancelText || tr("cancel");
            actions.appendChild(cancelBtn);
        }

        const okBtn = document.createElement("button");
        okBtn.type = "button";
        okBtn.className = "app-dlg-ok";
        okBtn.textContent = config.okText || tr("ok");
        actions.appendChild(okBtn);

        box.appendChild(actions);
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        document.documentElement.classList.add("app-dlg-open");

        let closed = false;

        function close(value) {

            if (closed) return;
            closed = true;

            document.removeEventListener("keydown", onKey, true);
            document.documentElement.classList.remove("app-dlg-open");

            overlay.classList.add("closing");

            setTimeout(function () {

                overlay.remove();

                if (previousFocus && previousFocus.focus) {
                    try { previousFocus.focus(); } catch (error) { }
                }

                resolve(value);

            }, 120);
        }

        function cancelValue() {
            return type === "confirm" ? false : (type === "prompt" ? null : undefined);
        }

        function okValue() {
            return type === "confirm" ? true : (type === "prompt" ? input.value : undefined);
        }

        function onKey(event) {

            if (event.key === "Escape") {
                event.preventDefault();
                close(cancelValue());
                return;
            }

            if (event.key === "Enter") {

                if (document.activeElement === cancelBtn) return;

                event.preventDefault();
                close(okValue());
                return;
            }

            // keep Tab inside the popup
            if (event.key === "Tab") {

                const items = Array.from(
                    box.querySelectorAll("input, button")
                );

                if (items.length === 0) return;

                const first = items[0];
                const last = items[items.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }

        document.addEventListener("keydown", onKey, true);

        okBtn.addEventListener("click", function () {
            close(okValue());
        });

        if (cancelBtn) {
            cancelBtn.addEventListener("click", function () {
                close(cancelValue());
            });
        }

        // tapping the dark area closes confirm / prompt (not plain messages)
        overlay.addEventListener("click", function (event) {
            if (event.target === overlay && type !== "alert") {
                close(cancelValue());
            }
        });

        setTimeout(function () {

            if (input) {
                input.focus();
                input.select();
            } else {
                okBtn.focus();
            }

        }, 30);
    }

    // -------------------------------------------------
    // PUBLIC API
    // -------------------------------------------------

    function asConfig(value) {
        return typeof value === "string" ? { message: value } : (value || {});
    }

    const appDialog = {

        alert: function (value) {

            const config = asConfig(value);
            const message = String(config.message === undefined ? "" : config.message);

            const icon = config.icon || classify(message);

            return open({
                type: "alert",
                icon: icon,
                title: config.title ||
                    tr(icon === "success" ? "success" : icon === "error" ? "error" : "notice"),
                message: message,
                okText: config.okText
            });
        },

        confirm: function (value) {

            const config = asConfig(value);

            return open({
                type: "confirm",
                icon: config.icon || (config.danger ? "warning" : "question"),
                title: config.title || tr("confirmTitle"),
                message: config.message,
                okText: config.okText,
                cancelText: config.cancelText,
                danger: !!config.danger
            });
        },

        prompt: function (value) {

            const config = asConfig(value);

            return open({
                type: "prompt",
                icon: config.icon || "question",
                title: config.title || tr("inputTitle"),
                message: config.message,
                defaultValue: config.defaultValue,
                placeholder: config.placeholder,
                okText: config.okText,
                cancelText: config.cancelText
            });
        }
    };

    // decides the icon for plain alert() messages
    function classify(message) {

        if (/success|સફળ/i.test(message)) return "success";

        if (/could not|couldn't|failed|error|not enough|greater than|શક્યું નથી|શકી નથી|ખોટું|પૂરતો સ્ટોક|વધારે છે|શક્યો નથી/i.test(message)) {
            return "error";
        }

        return "warning";
    }

    window.appDialog = appDialog;

    // Every existing alert("...") in the website now uses the new popup
    window.alert = function (message) {
        appDialog.alert(message);
    };

    // -------------------------------------------------
    // LOGOUT BUTTON: replace the browser "Are you sure?" box
    // -------------------------------------------------

    document.addEventListener("click", function (event) {

        const button = event.target.closest
            ? event.target.closest("#logoutBtn")
            : null;

        if (!button || button.dataset.confirmed === "1") return;

        event.preventDefault();
        event.stopImmediatePropagation();

        appDialog.confirm({
            icon: "warning",
            danger: true,
            title: tr("logout"),
            message: tr("logoutConfirm"),
            okText: tr("logout")
        }).then(function (confirmed) {

            if (!confirmed) return;

            // let the existing logout code run (its own confirm() says yes)
            const nativeConfirm = window.confirm;

            window.confirm = function () { return true; };
            button.dataset.confirmed = "1";

            try {
                button.click();
            } finally {
                window.confirm = nativeConfirm;
                delete button.dataset.confirmed;
            }
        });

    }, true);

})();