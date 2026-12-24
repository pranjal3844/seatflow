import { Router } from "express";

import {
  createReservationController,
} from "./reservation.controller.js";

const router = Router();

router.post("/", createReservationController);

export default router;