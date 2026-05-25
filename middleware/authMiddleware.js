// middleware/authMiddleware.js

function isAuthenticated(req, res, next) {
    // Check if the session exists and if the user is marked as loggedIn
    if (req.session && req.session.loggedIn) {
        // If authenticated, proceed to the next middleware/route handler
        return next();
    } else {
        // If not authenticated, redirect them to the login page
        // You can also send a 401 Unauthorized status if it's an API endpoint
        console.log("Unauthorized access attempt. Redirecting to login.");
        return res.redirect('/login');
    }
}

module.exports = {
    isAuthenticated
};