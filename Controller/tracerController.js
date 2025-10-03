const { traceModel, apiControlModel } = require("../models/Logs");

// function createLoggerMiddleware() {
//   const payload = []; // <-- lives inside the middleware

// const originalLog = console.log;
// const originalError = console.error;
// const originalWarn = console.warn;
// const requestStart = Date.now();
// const traceId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
// const logBuffer = [];

// console.log = function (...args) {
//     const message = args
//         .map(arg => (typeof arg === "object" ? JSON.stringify(arg) : arg))
//         .join(" ");
//     const logMessage = `[${new Date().toISOString()}] LOG: ${message}`;
//     originalLog(logMessage);
// };
// console.error = function (...args) {
//     const message = args
//         .map(arg => (typeof arg === "object" ? JSON.stringify(arg) : arg))
//         .join(" ");
//     const logMessage = `[${new Date().toISOString()}] ERROR: ${message}`;
//     originalError(logMessage);
// };
// console.warn = function (...args) {
//     const message = args
//         .map(arg => (typeof arg === "object" ? JSON.stringify(arg) : arg))
//         .join(" ");
//     const logMessage = `[${new Date().toISOString()}] WARN: ${message}`;
//     originalWarn(logMessage);
// }
// console.info = function (...args) {
//     const message = args
//         .map(arg => (typeof arg === "object" ? JSON.stringify(arg) : arg))
//         .join(" ");
//     const logMessage = `[${new Date().toISOString()}] INFO: ${message}`;
//     originalWarn(logMessage);
// }




// function createLogger(logType, originalFn) {
//     return function (...args) {
//         const timestamp = new Date().toISOString();
//         logBuffer.push({
//             time: timestamp,
//             type: logType.toUpperCase(),
//             message: args.map(String).join(' '),
//             method: req.method,
//             endpoint: req.originalUrl,
//         });
//     };
// }
// }

// const payload = []; // <-- lives inside the middleware

// // Save original console methods
// const originalLog = console.log;
// const originalError = console.error;
// const originalWarn = console.warn;

// function pushLog(level, args) {
//     const message = args
//         .map(arg => (typeof arg === "object" ? JSON.stringify(arg) : arg))
//         .join(" ");

//     const logEntry = {
//         level,
//         message,
//         timestamp: new Date().toISOString(),
//     };

//     payload.push(logEntry);

//     // Print to terminal
//     const formatted = `[${logEntry.timestamp}] ${level.toUpperCase()}: ${message}`;
//     if (level === "error") originalError(formatted);
//     else if (level === "warn") originalWarn(formatted);
//     else originalLog(formatted);
// }

// // Override console methods once
// console.log = (...args) => pushLog("log", args);
// console.error = (...args) => pushLog("error", args);
// console.warn = (...args) => pushLog("warn", args);


async function getAllLogs(req, res) {
    try {
        const allLOgs = await traceModel.aggregate([
            {
                $group: {
                    _id: "$apiName",
                    totalCalls: { $sum: 1 },
                    avgResponseTime: { $avg: "$responseTime" },
                    errorCount: {
                        $sum: {
                            $cond: [{ $gte: ["$statusCode", 400] }, 1, 0]
                        }
                    },
                    lastCall: { $push: "$timestamp" },
                    statusCodes: { $push: "$statusCode" },
                    responseTimes: { $push: "$responseTime" }
                }
            },
            { $sort: { totalCalls: -1 } }
        ]);
        if (!allLOgs || allLOgs.length === 0) {
            return res.status(404).json({ message: "No logs found" });
        }
        res.status(200).json({ logs: allLOgs });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
    // res.status(200).json({ message: "Get all logs - Not implemented yet" });
}


async function getAllApicontrols(req, res) {
    // console.log("first")
    const data = await apiControlModel.find();
    res.status(200).send(data);
}

async function updateControls(req, res) {
    try {
        const { id, ...updateData } = req.body;
        // console.log(id, updateData)

        const updated = await apiControlModel.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ success: false, message: "Control not found" });
        }

        res.json({ success: true, data: updated });
    } catch (err) {
        console.error("Error updating controls:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
}

async function getTracerLog(req, res) {
    const data = await traceModel.aggregate([
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                records: { $push: "$$ROOT" }
            }
        },
        { $sort: { _id: -1 } } // latest dates first
    ]);
    res.status(200).send(data);
}

module.exports = { getAllLogs, getAllApicontrols, updateControls, getTracerLog };


