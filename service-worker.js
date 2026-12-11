const CACHE_NAME = "sticker-donation-v10";

const FIREBASE_SDK_FILES = [
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js",
    "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js"
];

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./login.html",
    "./stickers.html",
    "./daily-entry.html",
    "./history.html",
    "./settings.html",
    "./manifest.json",

    "./css/style.css",
    "./assets/fonts/NotoSansGujarati.ttf",

    "./js/firebase.js",
    "./js/auth-check.js",
    "./js/language.js",
    "./js/extra-translations.js",
    "./js/language-switch.js",
    "./js/theme.js",
    "./js/dialog.js",
    "./js/app-refresh.js",
    "./js/dashboard.js",
    "./js/stickers.js",
    "./js/daily-entry.js",
    "./js/stock-labels.js",
    "./js/calculation.js",
    "./js/history.js",
    "./js/history-labels.js",
    "./js/sticker-thumbs.js",
    "./js/login.js",
    "./js/logout.js",

    "./assets/images/bhagwan-login.jpg",
    "./assets/images/icon-192.png",
    "./assets/images/icon-512-new.png",

    "./assets/images/7.jpeg",
    "./assets/images/9.jpeg",
    "./assets/images/11.jpeg",
    "./assets/images/12.jpeg",
    "./assets/images/13.jpeg",
    "./assets/images/14.jpeg",
    "./assets/images/15.jpeg",
    "./assets/images/16.png",
    "./assets/images/17.png"
];


// INSTALL
self.addEventListener("install", function (event) {

    event.waitUntil((async function () {

        const cache = await caches.open(CACHE_NAME);

        await Promise.all(
            FILES_TO_CACHE.map(async function (file) {

                try {

                    const fileURL = new URL(
                        file,
                        self.registration.scope
                    ).href;

                    const response = await fetch(fileURL, {
                        cache: "reload"
                    });

                    if (response.ok) {
                        await cache.put(fileURL, response);
                    }

                } catch (error) {

                    console.warn("Cache failed:", file, error);

                }

            })
        );


        // FIREBASE SDK CACHE
        await Promise.all(
            FIREBASE_SDK_FILES.map(async function (url) {

                try {

                    const request = new Request(url, {
                        mode: "no-cors"
                    });

                    const response = await fetch(request);

                    await cache.put(request, response);

                } catch (error) {

                    console.warn("SDK cache failed:", url, error);

                }

            })
        );


        await self.skipWaiting();

    })());

});


// ACTIVATE
self.addEventListener("activate", function (event) {

    event.waitUntil((async function () {

        const cacheNames = await caches.keys();

        await Promise.all(

            cacheNames.map(function (name) {

                if (
                    name.startsWith("sticker-donation-") &&
                    name !== CACHE_NAME
                ) {

                    return caches.delete(name);

                }

            })

        );

        await self.clients.claim();

        console.log("Service Worker v10 Activated");

    })());

});


// FETCH
self.addEventListener("fetch", function (event) {

    const request = event.request;

    if (request.method !== "GET") return;

    const requestURL = new URL(request.url);


    // FIREBASE SDK
    if (FIREBASE_SDK_FILES.includes(requestURL.href)) {

        event.respondWith((async function () {

            const cache = await caches.open(CACHE_NAME);

            const cached = await cache.match(request);

            try {

                const response = await fetch(request, {
                    cache: "no-store"
                });

                if (response.ok || response.type === "opaque") {

                    await cache.put(request, response.clone());

                }

                return response;

            } catch (error) {

                return cached || new Response(
                    "Firebase SDK unavailable offline.",
                    { status: 503 }
                );

            }

        })());

        return;

    }


    // SAME WEBSITE ONLY
    if (requestURL.origin !== self.location.origin) {
        return;
    }


    // HTML PAGES: NETWORK FIRST
    if (request.mode === "navigate") {

        event.respondWith((async function () {

            const cache = await caches.open(CACHE_NAME);

            try {

                const response = await fetch(request, {
                    cache: "no-store"
                });

                if (response.ok) {

                    await cache.put(request, response.clone());

                }

                return response;

            } catch (error) {

                return (
                    await cache.match(request)
                ) || (
                    await cache.match(
                        new URL("./index.html", self.registration.scope).href
                    )
                ) || new Response("Page unavailable offline.", {
                    status: 503
                });

            }

        })());

        return;

    }


    // CSS AND JAVASCRIPT: NETWORK FIRST
    if (
        request.destination === "script" ||
        request.destination === "style"
    ) {

        event.respondWith((async function () {

            const cache = await caches.open(CACHE_NAME);

            try {

                const response = await fetch(request, {
                    cache: "no-store"
                });

                if (response.ok) {

                    await cache.put(request, response.clone());

                }

                return response;

            } catch (error) {

                return (
                    await cache.match(request)
                ) || new Response("File unavailable offline.", {
                    status: 503
                });

            }

        })());

        return;

    }


    // IMAGES AND OTHER FILES: NETWORK FIRST
    event.respondWith((async function () {

        const cache = await caches.open(CACHE_NAME);

        try {

            const response = await fetch(request, {
                cache: "no-store"
            });

            if (response.ok) {

                await cache.put(request, response.clone());

            }

            return response;

        } catch (error) {

            const cached = await cache.match(request);

            return cached || new Response(
                "File unavailable offline.",
                { status: 503 }
            );

        }

    })());

});