"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.me = exports.login = exports.signup = void 0;
const zod_1 = require("zod");
const db_1 = __importDefault(require("../models/db"));
const security_1 = require("../utils/security");
const signupSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(2),
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
});
const toAuthPayload = (user) => ({
    token: (0, security_1.createToken)(user.id, user.email),
    user,
});
const signup = async (req, res) => {
    try {
        const data = signupSchema.parse(req.body);
        const existingUser = await db_1.default.user.findUnique({
            where: { email: data.email.toLowerCase() },
            select: { id: true },
        });
        if (existingUser) {
            res.status(409).json({ error: 'An account with this email already exists' });
            return;
        }
        const user = await db_1.default.user.create({
            data: {
                name: data.name.trim(),
                email: data.email.toLowerCase(),
                passwordHash: (0, security_1.hashPassword)(data.password),
            },
            select: {
                id: true,
                email: true,
                name: true,
            },
        });
        res.status(201).json(toAuthPayload(user));
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.issues });
            return;
        }
        res.status(500).json({ error: 'Failed to create account' });
    }
};
exports.signup = signup;
const login = async (req, res) => {
    try {
        const data = loginSchema.parse(req.body);
        const user = await db_1.default.user.findUnique({
            where: { email: data.email.toLowerCase() },
        });
        if (!user || !(0, security_1.verifyPassword)(data.password, user.passwordHash)) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }
        res.json(toAuthPayload({
            id: user.id,
            email: user.email,
            name: user.name,
        }));
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            res.status(400).json({ error: error.issues });
            return;
        }
        res.status(500).json({ error: 'Failed to login' });
    }
};
exports.login = login;
const me = async (req, res) => {
    try {
        const userId = req.auth?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }
        const user = await db_1.default.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
            },
        });
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json({ user });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch user profile' });
    }
};
exports.me = me;
