import { Router } from "express";
import {
    signUpGet,
    signUpPost,
    logInGet,
    logInPost,
    logOutGet,
} from "../controllers/authController.js";

const router = Router();

authRouter.get("/sign-up", signUpGet);
authRouter.post("/sign-up", signUpPost);
authRouter.get("/log-in", logInGet);
authRouter.post("/log-in", logInPost);
authRouter.get("/log-out", logOutGet);

export default authRouter;