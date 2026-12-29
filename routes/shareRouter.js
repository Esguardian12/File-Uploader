import { Router } from "express";
import { requireAuth } from "../controllers/authController.js";
import {
    shareFolderPost,
    sharedFolderGet,
    sharedFileDownloadGet,
} from "../controllers/shareController.js";

const shareRouter = Router();

shareRouter.post("/folders/:id/share", requireAuth, shareFolderPost);
shareRouter.get("/share/:token", sharedFolderGet);
shareRouter.get("/share/:token/files/:fileId/download", sharedFileDownloadGet);

export default shareRouter;