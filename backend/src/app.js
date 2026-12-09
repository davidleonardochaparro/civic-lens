// Node modules
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const connectSessionSequelize = require("connect-session-sequelize");
const cookieParser = require("cookie-parser");
const path = require("path");

// Custom modules
const { db } = require("./db");
const setupAssociations = require("./schemas/associations");
const { common } = require("./config/index.js");
const healthRoutes = require("./routes/health.routes");

// Routes
const googleRoutes = require("./routes/googleAuth.routes.js");
const authRoutes = require("./routes/auth.routes");
const issueRoutes = require("./routes/issue.routes");
const userRoutes = require("./routes/user.routes");
const errorHandler = require("./middlewares/errorHandler");
const rateLimiter = require("./middlewares/rateLimiter");

const app = express();

const SequelizeStore = connectSessionSequelize(session.Store);
const sessionStore = new SequelizeStore({
  db,
  tableName: "auth_sessions",
});

const publicDir = path.join(__dirname, "..", "public");

const corsOptions = {
  origin: [common.CLIENT_URL],
  credentials: true,
};

app.disable("x-powered-by"); // Hide server
app.set("trust proxy", "loopback"); // nginx on the same host sets X-Forwarded-* headers

// DB associations
setupAssociations();

// Middlewares
app.use(cors(corsOptions));
app.use(rateLimiter);
app.use(express.json());
app.use(cookieParser());
app.use(express.static(publicDir));
app.use(
  session({
    store: sessionStore,
    secret: common.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: common.AUTH_COOKIE_OPTIONS,
  }),
);
app.use("/api/v1", healthRoutes);
app.use("/api/v1", googleRoutes);
app.use("/api/v1", authRoutes);
app.use("/api/v1", userRoutes);
app.use("/api/v1", issueRoutes);

// Unknown API routes answer in JSON (the frontend always calls res.json())
app.use((req, res) => {
  res.status(404).json({ message: "Not found." });
});

app.use(errorHandler);

module.exports = { app, db, sessionStore };
