import express from "express";
import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorize.js";
import {
  listActiveMoods,
  listAllMoods,
  createMood,
  updateMood,
  deleteMood,
} from "../controllers/moodController.js";

const router = express.Router();

router.use(protect);

router.get("/", listActiveMoods);
router.get("/admin", authorize("admin"), listAllMoods);
router.post("/", authorize("admin"), createMood);
router.put("/:id", authorize("admin"), updateMood);
router.delete("/:id", authorize("admin"), deleteMood);

export default router;
