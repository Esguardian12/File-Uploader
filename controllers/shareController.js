import path from "node:path";
import { prisma } from "../lib/prisma.js";

function parseDurationToMs(durationStr) {
    const match = /^(\d+)([mhd])$/i.exec(durationStr.trim());
    if (!match) return null;

    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();

    const multipliers = {
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
    };

    return amount * multipliers[unit];
}

export async function shareFolderPost(req, res, next) {
    const folderId = Number(req.params.id);
    const { duration } = req.body;

    const durationMs = parseDurationToMs(duration || "");
    if (!durationMs || durationMs <= 0) {
        return res.status(400).send("Invalid duration format. Use formats like 1d, 10d, or 12h.");
    }

    try {
        const folder = await prisma.folder.findFirst({
            where: { id: folderId, userId: req.user.id },
            include: { files: { orderBy: { uploadedAt: "desc" } } },
        });
        if (!folder) return res.status(404).send("Folder not found.");

        const expiresAt = new Date(Date.now() + durationMs);
        const shareLink = await prisma.shareLink.create({
            data: {
                folderId,
                expiresAt,
            },
        });

        const shareUrl = `${req.protocol}://${req.get("host")}/share/${shareLink.id}`;
        res.render("folder", { folder, shareUrl, expiresAt, error: null });
    } catch (err) {
        next(err);
    }
}

export async function sharedFolderGet(req,res, next) {
    const { token } = req.params;

    try {
        const shareLink =  await prisma.shareLink.findUnique({
            where: { id: token },
            include: {
                folder: {
                    include: {
                        files: { orderBy: { uploadedAt: "desc" } },
                    },
                },
            },
        });

        if (!shareLink) {
            return res.status(404).send("Share link not found.");
        }

        if (new Date() > shareLink.expiresAt) {
            return res.status(410).send("This share link has expired.");
        }

        res.render("shared-folder", {
            folder: shareLink.folder,
            token: shareLink.id,
            expiresAt: shareLink.expiresAt,
        });
    } catch (err) {
        next(err);
    }
}

export async function sharedFileDownloadGet(req, res, next) {
    const { token } = req.params;
    const fileId = Number(req.params.fileId);

    try {
        const shareLink = await prisma.shareLink.findUnique({
            where: { id: token },
        });

        if (!shareLink || new Date() > shareLink.expiresAt) {
            return res.status(410).send("This share link is invalid or has expired.");
        }

        const file = await prisma.file.findFirst({
            where: { id: fileId, folderId: shareLink.folderId },
        });

        if(!file) {
            return res.status(404).send("File not found in this shared folder.");
        }

        if (file.url.startsWith("http")) {
            const downloadUrl = file.url.includes("/upload/")
            ? file.url.replace("/upload/", "/upload/fl_attachment/")
            : file.url;
        return res.redirect(downloadUrl);
        }

        res.download(path.resolve(file.url), file.name);
    } catch (err) {
        next(err);
    }
}