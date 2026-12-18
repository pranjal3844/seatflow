import { Router } from "express";

import {
  getEventsController,
  getSeatsController,
} from "./event.controller.js";

const router = Router();

router.get("/", getEventsController);

router.get("/:eventId/seats", getSeatsController);

export default router;