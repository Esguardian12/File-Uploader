import { Router } from "express";
import { requireAuth } from "../controllers/authController.js";
import {
    dashboardGet,
    folderCreatePost,
    folderDetailGet,
    folderUpdatePost,
    folderDeletePost,
} from "../controllers/folderController.js";

const folderRouter = Router();

folderRouter.get("/", dashboardGet);
folderRouter.post("/folders", requireAuth, folderCreatePost);
folderRouter.get("/folders/:id", requireAuth, folderDetailGet);
folderRouter.post("/folders/:id/update", requireAuth, folderUpdatePost);
folderRouter.post("/folders/:id/delete", requireAuth, folderDeletePost);

export default folderRouter;