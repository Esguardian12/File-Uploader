import { Router } from "express";
import { requireAuth } from "../controllers/authController.js";
import { upload } from "../middleware/upload.js";
import {
    fileUploadPost,
    fileDetailGet,
    fileDownloadGet,
    fileDeletePost,
} from "../controllers/fileController.js";

const fileRouter = Router();

fileRouter.post("/files/upload", requireAuth, upload.single("file"), fileUploadPost);
fileRouter.post("/folders/:folderId/upload", requireAuth, upload.single("file"), fileUploadPost);
fileRouter.get("/files/:id", requireAuth, fileDetailGet);
fileRouter.get("/files/:id/download", requireAuth, fileDownloadGet);
fileRouter.post("/files/:id/delete", requireAuth, fileDeletePost);

export default fileRouter;