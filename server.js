const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcryptjs');

const locations = require('./locations.json'); // Import the locations data

const app = express();
const port = 3000;
const mongoURI = "mongodb://127.0.0.1:27017/agricultureApp";

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Mongoose Schemas ---
const farmerSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    name: String,
    location: String, // The schema is already configured for a string, as per your request
    farmDetails: [{
        landSize: String,
        mainCrop: String,
        irrigationMethod: String,
        sowingDate: Date,
        createdAt: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now }
});

const Farmer = mongoose.model('Farmer', farmerSchema);

const calendarSchema = new mongoose.Schema({
    cropName: { type: String, required: true, unique: true },
    activities: [{ stage: String, start_day: Number, end_day: Number, description: String, critical_info: String }]
});
const CropCalendar = mongoose.model('CropCalendar', calendarSchema);

// --- Database Connection ---
mongoose.connect(mongoURI)
    .then(() => console.log("Successfully connected to MongoDB!"))
    .catch(err => {
        console.error("Database connection error:", err);
        process.exit(1);
    });

// --- API Endpoints ---

// User Registration
app.post('/api/register', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }
        const existingFarmer = await Farmer.findOne({ email });
        if (existingFarmer) {
            return res.status(400).json({ message: "Email already in use." });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newFarmer = new Farmer({ email, password: hashedPassword });
        const savedFarmer = await newFarmer.save();
        res.status(201).json({ message: "Registration successful!", farmerId: savedFarmer._id });
    } catch (error) {
        res.status(500).json({ message: "Server error during registration." });
    }
});

// User Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const farmer = await Farmer.findOne({ email });
        if (!farmer) {
            return res.status(404).json({ message: "Farmer not found with that email." });
        }
        const isMatch = await bcrypt.compare(password, farmer.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid password." });
        }
        res.status(200).json({ message: "Login successful!", farmerId: farmer._id, hasOnboarded: !!farmer.name });
    } catch (error) {
        res.status(500).json({ message: "Server error during login." });
    }
});

// Update farmer with onboarding details
app.post('/api/update-farmer/:id', async (req, res) => {
    try {
        const { name, location, landSize, mainCrop, irrigationMethod } = req.body;
        const farmer = await Farmer.findByIdAndUpdate(
            req.params.id,
            {
                $set: { name, location },
                $push: { farmDetails: { landSize, mainCrop, irrigationMethod, sowingDate: new Date() } }
            },
            { new: true }
        );
        res.status(200).json({ message: "Farmer details updated!", farmer });
    } catch (error) {
        res.status(500).json({ message: "Error updating farmer details." });
    }
});

// Get data for the logged-in farmer
app.get('/api/farmer-data/:id', async (req, res) => {
    try {
        const farmer = await Farmer.findById(req.params.id).select('-password');
        if (farmer) {
            res.status(200).json(farmer);
        } else {
            res.status(404).json({ message: "Farmer data not found." });
        }
    } catch (error) {
        res.status(500).json({ message: "Server error." });
    }
});

// Get crop calendar
app.get('/api/crop-calendar/:cropName', async (req, res) => {
    try {
        const calendar = await CropCalendar.findOne({ cropName: new RegExp(`^${req.params.cropName}$`, 'i') });
        if (calendar) {
            res.status(200).json(calendar);
        } else {
            res.status(404).json({ message: "Calendar not found for this crop." });
        }
    } catch (error) {
        res.status(500).json({ message: "Server error." });
    }
});

// --- API Endpoint for Today's Weather ---
app.post('/api/get-weather', async (req, res) => {
    const { location } = req.body;
    if (!location) {
        return res.status(400).json({ message: "Location is required." });
    }

    const [district, state] = location.split(',').map(s => s.trim());
    const coords = locations[state] && locations[state][district];
    
    if (!coords) {
        return res.status(404).json({ message: "Coordinates not found for this location." });
    }
    
    const apiKey = "adee59d19e74991904cc17bab968c06f"; 
    const apiUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${coords.lat}&lon=${coords.lon}&appid=${apiKey}&units=metric`;

    try {
        const response = await fetch(apiUrl);
        if (!response.ok) {
            throw new Error(`Weather API error: ${response.statusText}`);
        }
        const weatherData = await response.json();
        res.status(200).json(weatherData);
    } catch (error) {
        console.error("Failed to fetch weather data:", error);
        res.status(500).json({ message: "Failed to get weather." });
    }
});

// --- NEW API Endpoint for 4-Day Forecast ---
app.post('/api/get-forecast', async (req, res) => {
    const { location } = req.body;
    if (!location) {
        return res.status(400).json({ message: "Location is required." });
    }

    const [district, state] = location.split(',').map(s => s.trim());
    const coords = locations[state] && locations[state][district];
    
    if (!coords) {
        return res.status(404).json({ message: "Coordinates not found for this location." });
    }

    const apiKey = "adee59d19e74991904cc17bab968c06f"; 
    const apiUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${coords.lat}&lon=${coords.lon}&appid=${apiKey}&units=metric`;

    try {
        const response = await fetch(apiUrl);
        if (!response.ok) {
            throw new Error(`Weather API error: ${response.statusText}`);
        }
        const weatherData = await response.json();
        
        const dailyForecast = weatherData.list.filter(item => item.dt_txt.includes("12:00:00")).slice(0, 4);
        
        res.status(200).json(dailyForecast);
    } catch (error) {
        console.error("Failed to fetch weather forecast:", error);
        res.status(500).json({ message: "Failed to get weather forecast." });
    }
});

// --- Start Server ---
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});