"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyToken = exports.createToken = exports.verifyPassword = exports.hashPassword = void 0;
const crypto_1 = __importDefault(require("crypto"));
const TOKEN_SECRET = process.env.JWT_SECRET || 'development-secret-change-me';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;
const encode = (value) => Buffer.from(value).toString('base64url');
const decode = (value) => Buffer.from(value, 'base64url').toString('utf8');
const sign = (input) => crypto_1.default.createHmac('sha256', TOKEN_SECRET).update(input).digest('base64url');
const hashPassword = (password) => {
    const salt = crypto_1.default.randomBytes(16).toString('hex');
    const hash = crypto_1.default.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
};
exports.hashPassword = hashPassword;
const verifyPassword = (password, storedHash) => {
    const [salt, originalHash] = storedHash.split(':');
    if (!salt || !originalHash) {
        return false;
    }
    const currentHash = crypto_1.default.scryptSync(password, salt, 64).toString('hex');
    return crypto_1.default.timingSafeEqual(Buffer.from(originalHash, 'hex'), Buffer.from(currentHash, 'hex'));
};
exports.verifyPassword = verifyPassword;
const createToken = (userId, email) => {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
        sub: userId,
        email,
        iat: now,
        exp: now + TOKEN_TTL_SECONDS,
    };
    const header = { alg: 'HS256', typ: 'JWT' };
    const encodedHeader = encode(JSON.stringify(header));
    const encodedPayload = encode(JSON.stringify(payload));
    const signature = sign(`${encodedHeader}.${encodedPayload}`);
    return `${encodedHeader}.${encodedPayload}.${signature}`;
};
exports.createToken = createToken;
const verifyToken = (token) => {
    const [encodedHeader, encodedPayload, signature] = token.split('.');
    if (!encodedHeader || !encodedPayload || !signature) {
        return null;
    }
    const expectedSignature = sign(`${encodedHeader}.${encodedPayload}`);
    if (signature !== expectedSignature) {
        return null;
    }
    const payload = JSON.parse(decode(encodedPayload));
    if (payload.exp < Math.floor(Date.now() / 1000)) {
        return null;
    }
    return payload;
};
exports.verifyToken = verifyToken;
