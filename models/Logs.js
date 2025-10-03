import mongoose from "mongoose";

const tracerSchema = new mongoose.Schema({
    timestamp: {
        type: Date,
        default: Date.now,
    },
    apiName: {
        type: String,
        required: true,
    },
    statusCode: {
        type: Number,
        required: true,
    },
    responseTime: {
        type: Number,
        required: true,
    },
    logs: [
        {
            level: {
                type: String,
                enum: ["log", "info", "warn", "error", "debug"],
                required: true,
            },
            message: {
                type: String,
                required: true,
            },
            timestamp: {
                type: Date,
                default: Date.now,
            },
        },
    ],
    method: {
        type: String,
        required: true,
    },
    apikey: {
        type: String,
        required: true,
    },

},
    { timestamps: true }
);

export const traceModel = mongoose.model("tracer_logs", tracerSchema);

const ApiControlSchema = new mongoose.Schema(
    {
        apiName: {
            type: String,
            required: true,
        },
        api: {
            type: Boolean,
            default: false,
        },
        tracer: {
            type: Boolean,
            default: false,
        },
        limit: {
            type: Boolean,
            default: false,
        },
        numberOfRequests: {
            type: Number,
            required: true,
            default: 5,
            min: 1,
        },
        rate: {
            type: Number,
            required: true,
            default: 60,
            min: 1,
        },
        schedule: {
            type: Boolean,
            default: false,
        },
        startTime: {
            type: String,
            default: "09:00",
        },
        endTime: {
            type: String,
            default: "17:00",
        },
    },
    { timestamps: true }
);

export const apiControlModel = mongoose.model("ApiControl", ApiControlSchema);


