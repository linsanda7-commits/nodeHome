//controller/authController
const userModel = require('../models/userModel');
const path = require('path'); // Import the path module

async function authenticate(req, res) {
    const { username, password } = req.body;

    try {
        const results = await userModel.getUserByUsernameAndPassword(username, password);

        if (results.length > 0) {
            req.session.loggedIn = true;
            req.session.username = username;
            res.redirect('/menu');
        } else {
            res.redirect('/login');
        }
    } catch (error) {
        console.error('Authentication error:', error);
        res.redirect('/login'); // Redirect with error
    }
}

function serveMenu(req, res) {
    if (req.session.loggedIn) {
        // Use res.render instead of res.sendFile
        // 'menu' refers to menu.ejs in your configured 'views' directory
        res.render('menu', { username: req.session.username });
    } else {
        res.redirect('/login');
    }
}

function serveLogin(req, res) {
    res.sendFile(require('path').join(__dirname, '../public', 'login.html'));
}

module.exports = { authenticate, serveMenu, serveLogin };
