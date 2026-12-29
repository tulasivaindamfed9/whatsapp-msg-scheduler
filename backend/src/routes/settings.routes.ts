
import { Router } from "express";

import {
  getSettingsController,
  updateSettingsController,
} from "../controllers/settings.controller";

import { authenticateToken } from "../middlewares/auth.middleware";

const settingsRouter = Router();

// Every settings endpoint requires authentication.
settingsRouter.use(authenticateToken);

settingsRouter.get("/", getSettingsController);

settingsRouter.patch("/", updateSettingsController);

export default settingsRouter;
