import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";

import authRouter from "./routes/auth";
import usersRouter from "./routes/users";
import eventsRouter from "./routes/events";
import criteriaRouter from "./routes/criteria";
import contestantsRouter from "./routes/contestants";
import judgesRouter from "./routes/judges";
import scoresRouter from "./routes/scores";
import resultsRouter from "./routes/results";

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/events", eventsRouter);
app.use("/api/events", criteriaRouter);
app.use("/api/events", contestantsRouter);
app.use("/api/events", judgesRouter);
app.use("/api/events", scoresRouter);
app.use("/api/events", resultsRouter);
// criteria/contestants/judges also expose /api/events/criteria/:id style
// update/delete routes mounted under the same /api/events prefix above.

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// Serve the built React client (client/dist), if present, so the whole app
// runs from a single Node process/port.
const clientDist = path.join(__dirname, "..", "..", "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Scoring Tabulator server running on http://localhost:${PORT}`);
});
