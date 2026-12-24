import { body, validationResult } from "express-validator";
import bcrypt from "bcryptjs";
import passport from "../config/passport.js";
import { prisma } from "../lib/prisma.js";

const validateSignUp = [
    body("email")
        .trim()
        .isEmail()
        .withMessage("Please enter a valid email address.")
        .normalizeEmail()
        .custom(async (value) => {
            const existing = await prisma.user.findUnique({ where: { email: value } });
            if (existing) throw new Error("Email is already registered.");
            return true;
        }),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters."),
    body("confirmPassword").custom((value, { req }) => {
        if (value !== req.body.password) throw new Error("Passwords do not match.");
        return true;
    }),
];

export function signUpGet(req, res) {
    res.render("sign-up", { errors: [], formData: {} });
}

export const signUpPost = [
    validateSignUp,
    async (req, res, next) => {
        const errors = validationResult(req);
        const { email, password } = req.body;

        if (!errors.isEmpty()) {
            return res.status(400).render("sign-up", {
                errors: errors.array(),
                formData: { email },
            });
        }

        try {
            const hashedPassword = await bcrypt.hash(password, 10);
            await prisma.user.create({
                data: {
                    email: email.toLowerCase(),
                    password: hashedPassword,
                },
            });
            res.redirect("/log-in");
        } catch (err) {
            next(err);
        }
    },
];

export function logInGet(req, res) {
    const messages = req.session.messages || [];
    req.session.messages = [];
    res.render("log-in", { messages });
}

export const logInPost = passport.authenticate("local", {
    successRedirect: "/",
    failureRedirect: "/log-in",
    failureMessage: true,
});

export function logOutGet(req, res, next) {
    req.logout((err) => {
        if (err) return next(err);
        res.redirect("/log-in");
    });
}

export function requireAuth(req, res, next) {
    if (!req.user) return res.redirect("/log-in");
    next();
}
