const LOGIN_DURATION = 24 * 60 * 60 * 1000; // 24 Hours

auth.onAuthStateChanged(function (user) {

    if (user) {

        const loginTime = localStorage.getItem("stickerSevaLoginTime");

        // Login time missing hoy
        if (!loginTime) {
            auth.signOut();
            localStorage.removeItem("stickerSevaLoginTime");
            window.location.replace("login.html");
            return;
        }

        // Check 24 Hours Expiry
        const currentTime = Date.now();
        const elapsedTime = currentTime - Number(loginTime);

        if (elapsedTime >= LOGIN_DURATION || elapsedTime < 0) {

            localStorage.removeItem("stickerSevaLoginTime");

            auth.signOut().then(function () {
                window.location.replace("login.html");
            });

            return;
        }

        console.log("User logged in:", user.email);

        // Automatic logout after 24 hours
const remainingTime = LOGIN_DURATION - elapsedTime;

setTimeout(function () {

    localStorage.removeItem("stickerSevaLoginTime");

    auth.signOut().then(function () {
        window.location.replace("login.html");
    });

}, remainingTime);

    } else {

        localStorage.removeItem("stickerSevaLoginTime");

        console.log("User not logged in. Redirecting to login page...");

        window.location.replace("login.html");
    }

});