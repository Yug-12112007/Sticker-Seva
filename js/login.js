
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = loginForm.querySelector("button");

// Login Form Submit
loginForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginMessage.textContent = "";

    // Email validation
    if (email === "") {
        loginMessage.style.color = "red";
        loginMessage.textContent = "Please enter your email address.";
        return;
    }

    // Password validation
    if (password === "") {
        loginMessage.style.color = "red";
        loginMessage.textContent = "Please enter your password.";
        return;
    }

    // Email format validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
        loginMessage.style.color = "red";
        loginMessage.textContent = "Please enter a valid email address.";
        return;
    }

    // Start Login
    loginButton.disabled = true;
    loginMessage.style.color = "orange";
    loginMessage.textContent = "Logging in...";

    // Firebase Authentication
    auth.signInWithEmailAndPassword(email, password)

        .then(function () {

    // Save login time (24 Hours)
    localStorage.setItem(
        "stickerSevaLoginTime",
        Date.now().toString()
    );

    loginMessage.style.color = "green";
    loginMessage.textContent = "Login successful!";

    window.location.href = "index.html";

})

        .catch(function (error) {

            loginMessage.style.color = "red";

            if (
                error.code === "auth/invalid-credential" ||
                error.code === "auth/wrong-password" ||
                error.code === "auth/user-not-found"
            ) {
                loginMessage.textContent = "Invalid email or password.";
            }

            else if (error.code === "auth/too-many-requests") {
                loginMessage.textContent =
                    "Too many attempts. Please try again later.";
            }

            else {
                console.error(error);
                loginMessage.textContent = "Login failed. Please try again.";
            }

            loginButton.disabled = false;

        });

});
