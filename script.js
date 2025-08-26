function login() {
    var username = document.getElementById('username').value;
    var password = document.getElementById('password').value;

    // Add logic for actual username/password check here
    if (username && password) {
        console.log('Login Successful'); // Log when the button is clicked // Pop-up message after clicking login
        setTimeout(function() {
            window.location.href = "home.html"; // Redirect to homepage after delay
        }, 1000); // Delay of 1 second (1000 milliseconds)
    } else {
        alert('Please enter both username and password.');
    }
}
