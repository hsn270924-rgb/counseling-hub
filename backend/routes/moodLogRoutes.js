import express from "express";
import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorize.js";
import {
  upsertTodayLog,
  getMyLogs,
  getTodayLog,
  getCounselorClients,
  getClientMoodDetail,
} from "../controllers/moodLogController.js";

const router = express.Router();

router.use(protect);

router.post("/", authorize("user"), upsertTodayLog);
router.get("/me", authorize("user"), getMyLogs);
router.get("/today", authorize("user"), getTodayLog);
router.get("/clients", authorize("counselor"), getCounselorClients);
router.get("/clients/:userId", authorize("counselor"), getClientMoodDetail);

export default router;
