import { Router } from "express";
import { optionalAuthenticateJwt } from "../middlewares/jwt.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createFeedbackSchema } from "../validators/feedback.validator.js";
import { createFeedbackController } from "../controllers/feedback.controller.js";

const router = Router();

router.post(
  "/",
  optionalAuthenticateJwt,
  validate(createFeedbackSchema),
  createFeedbackController,
);

export default router;
