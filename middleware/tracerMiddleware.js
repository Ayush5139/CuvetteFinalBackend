const axios = require("axios");
const { traceModel, apiControlModel } = require("../models/Logs");
const apiKey = "abcd1234-ef56-7890-gh12-ijkl345678mn"
const rateLimit = require("express-rate-limit");
const { ipKeyGenerator } = require("express-rate-limit");

let routeConfigs = [];

const limiters = new Map();

function buildLimiters() {
    limiters.clear();
    for (const cfg of routeConfigs) {
        const limiter = rateLimit({
            windowMs: cfg.windowMs,
            max: cfg.limit,
            keyGenerator: (req) => {
                const ip = ipKeyGenerator(req);
                return `${ip} -${req.path}`;
            },
            handler: (req, res) =>
                res.status(429).json({ error: "Too many requests" }),
            standardHeaders: true,
            legacyHeaders: false,
        });
        // store by path (and method if you want)
        limiters.set(cfg.apiName, limiter);
    }
    console.log("[RateLimiter] Rebuilt limiters");
}

async function loadConfigs() {
    try {
        const rows = await apiControlModel.find();
        // console.log(rows, "rowas")
        routeConfigs = rows.map(r => ({
            apiName: r.apiName,
            method: r.method ? r.method.toUpperCase() : null,
            limit: r.numberOfRequests,
            windowMs: r.rate * 1000 || 60 * 1000
        }));
        // limit
        buildLimiters()
        console.log("[RateLimiter] Loaded route configs from DB");
    } catch (err) {
        console.error("[RateLimiter] Failed to load configs:", err);
    }
}

loadConfigs();

setInterval(loadConfigs, 5 * 60 * 1000);

const dynamicLimiter = (req, res, next) => {
    const limiter = limiters.get(req.path);
    if (limiter) {
        return limiter(req, res, next);
    }
    next(); // no limiter for this route
};

function toMinutes(timeStr) {
    const [h, m] = timeStr.split(":").map(Number);
    return h * 60 + m;
}

const tracerMiddleware = async (req, res, next) => {
    const start = Date.now();

    const payload = [];
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;
    const originalInfo = console.info;

    function pushLog(level, args) {
        const message = args
            .map(arg => (typeof arg === "object" ? JSON.stringify(arg) : arg))
            .join(" ");

        const logEntry = {
            level,
            message,
            timestamp: new Date().toISOString(),
        };

        payload.push(logEntry);

        // Print to terminal
        // const formatted = `[${logEntry.timestamp}] ${level.toUpperCase()}: ${message}`;
        // if (level === "error") originalError(formatted);
        // else if (level === "warn") originalWarn(formatted);
        // else originalLog(formatted);
    }


    console.log = (...args) => pushLog("log", args);
    console.error = (...args) => pushLog("error", args);
    console.warn = (...args) => pushLog("warn", args);
    console.info = (...args) => pushLog("info", args);


    if (apiKey) {
        // const clientKey = req.headers['authorization'];
        const clientKey = req.headers['x-api-key'];
        // console.log(authHeader, "clientKey")
        originalLog(clientKey, "req.hheadersreq.hheaders")
        if (clientKey !== apiKey) {
            res.status(401).json({ error: "Unauthorized - Invalid API Key" });
            pushLog("error", ["Unauthorized request"], {
                method: req.method,
                endpoint: req.originalUrl,
                statusCode: 401,
                //   traceId,
            });
            return;
        }
    }

    originalLog(req.originalUrl, "req.originalLogreq.originalLogreq.originalLog")

    try {
        // 🔑 API Key Check
        if (apiKey) {
            const clientKey = req.headers["x-api-key"];
            if (clientKey !== apiKey) {
                res.status(401).json({ error: "Unauthorized - Invalid API Key" });
                return;
            }
        }

        // 🔍 API Control Check
        const response = await apiControlModel.findOne({ apiName: req.originalUrl });
        if (response) {
            if (response.api === true) {
                return res.status(429).json({ error: "API Disabled" });
            }

            if (response.schedule === true) {
                const now = new Date();
                const time24h = now.toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                });

                const toMinutes = (t) => {
                    const [h, m] = t.split(":").map(Number);
                    return h * 60 + m;
                };

                const start = toMinutes(response.startTime);
                const end = toMinutes(response.endTime);
                const now1 = toMinutes(time24h);

                let inSchedule;
                if (start <= end) {
                    // normal range
                    inSchedule = now1 >= start && now1 <= end;
                } else {
                    // overnight range
                    inSchedule = now1 >= start || now1 <= end;
                }

                if (!inSchedule) {
                    return res.status(429).json({ error: "API Disabled due to Schedule" });
                }
            }
        } else {
            // create entry if not exists
            await apiControlModel.create({ apiName: req.originalUrl });
        }


        res.on("finish", async () => {
            const duration = Date.now() - start;


            console.log = originalLog
            console.error = originalError
            console.warn = originalWarn
            console.info = originalInfo

            // console.log("Payload:", payload);

            const logData = {
                timestamp: new Date().toISOString(),
                apiName: req.originalUrl,
                statusCode: res.statusCode,
                responseTime: duration,
                logs: payload,
                method: req.method,
                apikey: apiKey
            };

            // console.log(logData)
            if (response.tracer === false) {
                traceModel.create(logData).then(() => {
                    console.log("Trace saved:", logData);
                }).catch((err) => {
                    console.error("Failed to save trace:", err.message);
                })
            }

        });

        next();

    } catch (err) {
        // Restore console if error happens before finish
        console.log = originalLog;
        console.error = originalError;
        console.warn = originalWarn;
        console.info = originalInfo;

        next(err);
    }
};

module.exports = [tracerMiddleware, dynamicLimiter]
