import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  sendRequest,
  respondToRequest,
  getIncomingRequests,
  getContacts,
  removeConnection,
} from "../controllers/requestController.js";

const router = express.Router();

// Every route here needs the user to be logged in
router.use(protect);

router.post("/:receiverId", sendRequest);
router.patch("/:requestId", respondToRequest);
router.get("/incoming", getIncomingRequests);
router.get("/contacts", getContacts);
router.get("/remove-connection", removeConnection);

export default router;
