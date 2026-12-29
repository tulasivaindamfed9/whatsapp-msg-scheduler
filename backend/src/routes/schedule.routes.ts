
import { Router } from "express";

import {
  createScheduleController,
  deleteScheduleController,
  getScheduleController,
  getSchedulesController,
  updateScheduleController,
} from "../controllers/schedule.controller";

import { authenticateToken } from "../middlewares/auth.middleware";

const scheduleRouter = Router();

// Every schedule endpoint requires a valid login token.
scheduleRouter.use(authenticateToken);

scheduleRouter.post("/", createScheduleController);

scheduleRouter.get("/", getSchedulesController);

scheduleRouter.get("/:scheduleId", getScheduleController);

scheduleRouter.patch("/:scheduleId", updateScheduleController);

scheduleRouter.delete("/:scheduleId", deleteScheduleController);

export default scheduleRouter;
