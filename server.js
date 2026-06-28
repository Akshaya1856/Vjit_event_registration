const express = require('express');
const path = require('path');
const app = express();

// The server's port number
const PORT = process.env.PORT || 3000;

// Central Server Database (Stored in your laptop's memory)
let centralDatabase = [];

// Allow the server to read JSON data and look inside the "public" folder
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Endpoint: Students send data here
app.post('/api/register', (req, res) => {
    const studentData = req.body;
    
    // If student already exists, update their record; otherwise, add them
    const index = centralDatabase.findIndex(item => item.id === studentData.id);
    if (index > -1) {
        centralDatabase[index] = studentData;
    } else {
        centralDatabase.push(studentData);
    }
    
    res.status(200).json({ message: "Saved to central server successfully!" });
});

// API Endpoint: Admin page fetches everyone's data from here
app.get('/api/admin/records', (req, res) => {
    res.status(200).json(centralDatabase);
});

// Route to serve the admin login page easily
app.get('/admin-portal', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/admin.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`===================================================`);
    console.log(`🚀 VJIT Server is running live on http://localhost:${PORT}`);
    console.log(`===================================================`);
});