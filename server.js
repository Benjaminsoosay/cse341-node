const express = require('express');
const { MongoClient } = require('mongodb');
const dns = require('node:dns/promises');

// DNS fix for Windows + Node.js v22
dns.setServers(['1.1.1.1', '8.8.8.8']);

const app = express();
const port = process.env.PORT || 3000;

// Your working connection string
const uri = "mongodb+srv://Benjamin:Angelroll12345@cluster0.ce1rirr.mongodb.net/?appName=Cluster0";
const client = new MongoClient(uri);

let db;

// Middleware
app.use(express.json());

// ----- Routes -----

// GET /users - list all users
app.get('/users', async (req, res) => {
    try {
        const users = await db.collection('users').find({}).toArray();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /users/:email - find user by email
app.get('/users/:email', async (req, res) => {
    try {
        const user = await db.collection('users').findOne({ email: req.params.email });
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /users - create a new user
app.post('/users', async (req, res) => {
    try {
        const { name, email, age } = req.body;
        if (!name || !email) {
            return res.status(400).json({ error: "Name and email are required" });
        }
        const result = await db.collection('users').insertOne({
            name,
            email,
            age: age || null,
            status: "active",
            createdAt: new Date()
        });
        res.status(201).json({ _id: result.insertedId, name, email, age });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /users/:email - update or add fields
app.put('/users/:email', async (req, res) => {
    try {
        const result = await db.collection('users').updateOne(
            { email: req.params.email },
            { $set: { ...req.body, updatedAt: new Date() } },
            { upsert: true }
        );
        res.json({
            matchedCount: result.matchedCount,
            modifiedCount: result.modifiedCount,
            upsertedId: result.upsertedId || null
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /users/:email
app.delete('/users/:email', async (req, res) => {
    try {
        const result = await db.collection('users').deleteOne({ email: req.params.email });
        if (result.deletedCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }
        res.json({ message: "User deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Root route
app.get('/', (req, res) => {
    res.send('API is running. Use /users');
});

// ----- Start server after DB connection -----
async function startServer() {
    try {
        await client.connect();
        db = client.db("myFirstDatabase");
        console.log("✅ Connected to MongoDB Atlas");

        app.listen(port, () => {
            console.log(`🚀 Server running on port ${port}`);
        });
    } catch (err) {
        console.error("❌ MongoDB connection error:", err);
        process.exit(1);
    }
}

startServer();