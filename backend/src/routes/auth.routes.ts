
import { Router } from "express";

import { register, login, getMe } from "../controllers/auth.controller";

import { authenticateToken } from "../middlewares/auth.middleware";

// Create a separate router for authentication APIs.
const authRouter = Router();


// Public route: anyone can register.
authRouter.post("/register", register);

// Public route: anyone can attempt to log in.
authRouter.post("/login", login);

// Protected route: only authenticated users can access it.
authRouter.get("/me", authenticateToken, getMe);


export default authRouter;
