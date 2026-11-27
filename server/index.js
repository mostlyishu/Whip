const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Whip server is running",
  });
});

const PORT = 5001;

app.listen(PORT, () => {
  console.log(`Whip server running on http://localhost:${PORT}`);
});