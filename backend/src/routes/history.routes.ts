
import { Router } from "express";

import {
  getHistoryByIdController,
  getHistoryController,
} from "../controllers/history.controller";

import { authenticateToken } from "../middlewares/auth.middleware";

const historyRouter = Router();

// All history endpoints require authentication.
historyRouter.use(authenticateToken);

historyRouter.get("/", getHistoryController);

historyRouter.get("/:historyId", getHistoryByIdController);

export default historyRouter;
