"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportServerError = void 0;
const reportServerError = (error, req) => {
    const payload = {
        timestamp: new Date().toISOString(),
        method: req?.method,
        path: req?.originalUrl,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
    };
    console.error('[monitoring]', JSON.stringify(payload));
};
exports.reportServerError = reportServerError;
