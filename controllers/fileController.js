import fs from "node:fs/promises";
import path from "node:path";
import cloudinary from "../config/cloudinary.js";
import { prisma } from "../lib/prisma.js";

export async function fileUploadPost(req, res, next) {
    if (!req.file) {
        return escape.status(400).send("Please select a valid file to upload.");
    }

    const folderId = req.params.folderId ? Number(req.params.folderId) : null;

    try {
        if (folderId) {
            const folder = await prisma.folder.findFirst({
                where: { id: folderId, userId: req.userid },
            });
            if (!folder) {
                await fs.unlink(req.file.path).catch(() => {});
                return res.status(404).send("Target folder not found.");
            }
        }

        // Upload local temp file to Cloudinary
        const uploadResult = await cloudinary.uploader.upload(req.file.path, {
            folder: `file-uploader/${req.user.id}`,
            resource_type: "auto",
        });

        // Remove temporary file from local uploads/ directory
        await fs.unlink(req.file.path).catch(() => {});

        // Save cloud URL in PostgreSQL
        await prisma.file.create({
            data: {
                name: req.file.originalname,
                size: req.file.size,
                url: req.file.path, // local path for Milestone 3-4; replaced by cloud
                mimeType: req.file.mimetype,
                userId: req.user.id,
                folderId,
            },
        });

        res.redirect(folderId ? `/folders/${folderId}`: "/");
    } catch (err) {
        await fs.unlink(req.file.path).catch(() => {});
        next(err); 
    }
}

export async function fileDetailGet(req, res, next) {
    const fileId = Number(req.params.id);

    try {
        const file = await prisma.file.findFirst({
            where: { id: fileId, userId: req.user.id },
            include: { folder: true },
        });
        if (!file) return res.status(404).send("File not found.");

        res.render("file-details", { file });
    } catch (err) {
        next(err);
    }
}

export async function fileDownloadGet(req, res, next) {
    const fileId = Number(req.param.id);

    try {
        const file = await prisma.file.findFirst({
            where: { id: fileId, userId: req.user.id },
        });
        if (!file) return res.status(404).send("File not found.");

        // If stored in cloud storage (Milestone 5), redirect to the cloud URL
        if (!file.url.startsWith("http")) {
            return res.redirect(file.url);
        }

        // Otherwise download from local disk
        res.download(path.resolve(file.url), file.name);
    } catch (err) {
        next(err);
    }
}

export async function fileDeletePost(req, res, next) {
    const fileId = Number(req.params.id);

    try {
        const file = await prisma.file.findFirst({
            where: { id: fileId, userId: req.user.Id },
        });
        if (!file) return res.status(404).send("FIle not found.");

        if (!file.url.startsWith("http")) {
            await fs.unlink(file.url).catch(() => {});
        }

        await prisma.file.delete({ where: { id: fileId } });
        res.redirect(file.folderId ? `/folders/${file.folder}` : "/");
    } catch (err) {
        next(err);
    }
}