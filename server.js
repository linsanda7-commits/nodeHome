// server.js
const express = require('express');
const session = require('express-session');
const path = require('path');
//const deliveryRoutes = require('./routes/delivery.routes');

const allRoutes = require('./routes');

const app = express();
const port = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
//serve static
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: '3f5e4c8b9d3e0a7b6f2c1d8a9e4f6b3c7d5e2a9f1c3b7d6e5f8a0c9b2d4e7f1',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));

// Set EJS as the view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views')); // Set the views directory

app.get('/check-session', (req, res) => {
    // ... session logic ...
});

// Use the delivery routes
// Now, all routes processed after this point will have req.session available
app.use('/', allRoutes);

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});