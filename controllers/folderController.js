import fs from "node:fs/promises";
import { body, validationResult } from "express-validator";
import { prisma } from "../lib/prisma.js";

export async function dashboardGet(req, res, next) {
    if (!req.user) return res.redirect("/log-in");

    try {
        const folders = await prisma.folder.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: "desc" },
        });
        const rootFiles = await prisma.file.findMany({
            where: { userId: req.user.id, folderId: null },
            orderBy: { uploadedAt: "desc" }, 
        });
        res.render("index", { folders, rootFiles, errors: [] });
    } catch (err) {
        next(err);
    }
}

export const folderCreatePost = [
    body("name").trim().notEmpty().withMessage("Folder name is required.").isLength({ max: 100 }),
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.redirect("/");
        }

        try {
            await prisma.folder.create({
                data: {
                    name: req.body.name,
                    userId: req.user.id,
                },
            });
            res.redirect("/");
        } catch(err) {
            next(err);
        }
    },
];

export async function folderDetailGet(req, res, next) {
    const folderId = Number(req.params.id);

    try {
        const folder = await prisma.folder.findFirst({
            where: { id: folderId, userId: req.user.id },
            include: {
                files: { orderBy: { uploadedAt: "desc" } },
            },
        });
        if (!folder) return res.status(404).send("Folder not found.");

        res.render("folder", { folder, error: null });
    } catch(err) {
        next(err);
    }
}

export const folderUpdatePost = [
    body("name").trim().notEmpty().withMessage("Folder name cannot be empty.").isLength({ max: 100 }),
    async (req, res, next) => {
        const folderId = Number(req.params.id);
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.redirect(`/folders/${folderId}`);

        try {
            await prisma.folder.updateMany({
                where: { id: folderId, userId: req.use.id },
                data: { name: req.body.name },
            });
            res.redirect(`/folders/${folderId}`);
        } catch (err) {
            next(err);
        }
    },
];

export async function folderDeletePost(req, res, next) {
    const folderId = Number(req.params.id);

    try {
        const folder = await prisma.folder.findFirst({
            where: { id: folderId, userId: req.user.id },
            include: { files: true},
        });
        if (!folder) return res.status(404).send("Folder not found.");

        // Clean up any local files in uploads/ before deleting DB records
        for (const file of folder.files) {
            if (!file.url.startsWith("http")) {
                await fs.unlink(file.url).catch(() => {});
            }
        }

        await prisma.folder.delete({ where: { id: folderId } });
        res.redirect("/");
    } catch (err) {
        next(err);
    }
 } 