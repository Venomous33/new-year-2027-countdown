const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 8080;

// Render uses /tmp for writable runtime files when available
const DATA_DIR = fs.existsSync("/tmp") ? "/tmp" : path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "greetings-2027.json");

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

app.use(express.json({ limit: "16kb" }));
app.use(express.static(path.join(__dirname, "public")));

function readGreetings() {
    try {
        if (!fs.existsSync(DATA_FILE)) {
            return [];
        }
        const raw = fs.readFileSync(DATA_FILE, "utf8");
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeGreetings(list) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(list.slice(0, 30), null, 2), "utf8");
    } catch (err) {
        console.error("Failed to write greetings:", err.message);
    }
}

app.get("/api/greetings", (req, res) => {
    res.json({ greetings: readGreetings() });
});

app.post("/api/greetings", (req, res) => {
    const name = String(req.body.name || "").trim().slice(0, 36);
    const style = String(req.body.style || "doraemon").trim().slice(0, 24);
    const message = String(req.body.message || "").trim().slice(0, 140);

    if (!name) {
        return res.status(400).json({ error: "Name is required" });
    }

    const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        style,
        message,
        createdAt: new Date().toISOString()
    };

    const current = readGreetings();
    current.unshift(entry);
    const trimmed = current.slice(0, 30);
    writeGreetings(trimmed);

    res.status(201).json({ greeting: entry, greetings: trimmed });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
