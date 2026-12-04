import express from "express";
import transactionController from "../controller/transaction.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();

router.post(
  "/",
  authMiddleware.authProtectedMiddleware,
  transactionController.createTransaction,
);
router.get(
  "/history",
  authMiddleware.authProtectedMiddleware,
  transactionController.getTransactionHistoryController,
);

router.post(
  "/initial-funds",
  authMiddleware.authSystemUserMiddleware,
  transactionController.createInitialFundsTransaction,
);

export default router;
