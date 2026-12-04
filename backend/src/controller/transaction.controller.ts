import type { Request, Response } from "express";
import transactionModel from "../models/transaction.model.js";
import accountModel from "../models/account.model.js";
import mongoose from "mongoose";
import ledgerModel from "../models/ledger.model.js";

//! Normal user transaction
async function createTransaction(req: Request, res: Response) {
  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

  // 1. Required fields
  if (!fromAccount || !toAccount || amount === undefined || !idempotencyKey) {
    return res.status(400).json({
      message: "Missing required fields",
    });
  }

  // 2. Validate amount
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({
      message: "Amount must be a valid positive number",
    });
  }

  // 3. Authentication check
  if (!req.userId) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  // 4. Check sender account ownership
  const isFromAccountExist = await accountModel.findOne({
    _id: fromAccount,
    user: req.userId,
  });

  if (!isFromAccountExist) {
    return res.status(404).json({
      message: "Sender account not found",
    });
  }

  // 5. Check receiver account
  const isToAccountExist = await accountModel.findById(toAccount);

  if (!isToAccountExist) {
    return res.status(404).json({
      message: "Receiver account not found",
    });
  }

  // 6. Prevent same-account transfer
  if (fromAccount.toString() === toAccount.toString()) {
    return res.status(400).json({
      message: "Cannot transfer to the same account",
    });
  }

  // 7. Check idempotency
  const isTransactionExists = await transactionModel.findOne({
    idempotencyKey,
  });

  if (isTransactionExists) {
    if (isTransactionExists.status === "Completed") {
      return res.status(200).json({
        message: "Transaction already processed",
        transaction: isTransactionExists,
      });
    }

    if (isTransactionExists.status === "Pending") {
      return res.status(200).json({
        message: "Transaction is pending",
      });
    }

    if (isTransactionExists.status === "Failed") {
      return res.status(409).json({
        message: "Transaction previously failed",
      });
    }

    if (isTransactionExists.status === "Reversed") {
      return res.status(409).json({
        message: "Transaction was reversed",
      });
    }
  }

  // 8. Check account status
  if (
    isFromAccountExist.status !== "Active" ||
    isToAccountExist.status !== "Active"
  ) {
    return res.status(400).json({
      message: "Both accounts must be active",
    });
  }

  // 9. Check sender balance
  const balance = await isFromAccountExist.getBalance();

  if (balance < amount) {
    return res.status(400).json({
      message: "Insufficient balance",
    });
  }

  // 10. Start database transaction
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const [transaction] = await transactionModel.create(
      [
        {
          fromAccount,
          toAccount,
          amount,
          idempotencyKey,
          status: "Pending",
        },
      ],
      { session },
    );

    if (!transaction) {
      throw new Error("Transaction creation failed");
    }

    // 11. Create debit ledger entry
    await ledgerModel.create(
      [
        {
          account: fromAccount,
          type: "Debit",
          amount,
          transaction: transaction._id,
        },
      ],
      { session },
    );

    // 12. Create credit ledger entry
    await ledgerModel.create(
      [
        {
          account: toAccount,
          type: "Credit",
          amount,
          transaction: transaction._id,
        },
      ],
      { session },
    );

    // 13. Update transaction status
    transaction.status = "Completed";
    await transaction.save({ session });

    // 14. Commit transaction
    await session.commitTransaction();

    return res.status(201).json({
      message: "Transaction completed successfully",
      transaction,
    });
  } catch (error) {
    await session.abortTransaction();

    console.error("Transaction error:", error);

    return res.status(500).json({
      message: "Transaction could not be completed",
    });
  } finally {
    await session.endSession();
  }
}

//! System user transaction for initial funds

async function createInitialFundsTransaction(req: Request, res: Response) {
  const { toAccount, amount, idempotencyKey } = req.body;

  // 1. Required fields
  if (!toAccount || amount === undefined || !idempotencyKey) {
    return res.status(400).json({
      message: "Missing required fields",
    });
  }

  // 2. Validate amount
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({
      message: "Amount must be a valid positive number",
    });
  }

  // 3. System user authentication
  if (!req.user) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  // 4. Check existing transaction
  const isTransactionExists = await transactionModel.findOne({
    idempotencyKey,
  });

  if (isTransactionExists) {
    if (isTransactionExists.status === "Completed") {
      return res.status(200).json({
        message: "Initial funds transaction already processed",
        transaction: isTransactionExists,
      });
    }

    return res.status(409).json({
      message: "Transaction with this idempotency key already exists",
    });
  }

  // 5. Find receiver account
  const toUserAccount = await accountModel.findById(toAccount);

  if (!toUserAccount) {
    return res.status(404).json({
      message: "Receiver account not found",
    });
  }

  // 6. Find system user's account
  const fromUserAccount = await accountModel.findOne({
    user: req.user._id,
  });

  if (!fromUserAccount) {
    return res.status(404).json({
      message: "System user account not found",
    });
  }

  // 7. Prevent same account transfer
  if (fromUserAccount._id.toString() === toUserAccount._id.toString()) {
    return res.status(400).json({
      message: "Cannot transfer to the same account",
    });
  }

  // 8. Check account status
  if (
    fromUserAccount.status !== "Active" ||
    toUserAccount.status !== "Active"
  ) {
    return res.status(400).json({
      message: "Both accounts must be active",
    });
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    // 9. Create transaction
    const [transaction] = await transactionModel.create(
      [
        {
          fromAccount: fromUserAccount._id,
          toAccount: toUserAccount._id,
          amount,
          idempotencyKey,
          status: "Pending",
        },
      ],
      { session },
    );

    if (!transaction) {
      throw new Error("Initial funds transaction creation failed");
    }

    // 10. Debit system account (no balance restriction)
    await ledgerModel.create(
      [
        {
          account: fromUserAccount._id,
          type: "Debit",
          amount,
          transaction: transaction._id,
        },
      ],
      { session },
    );

    // 11. Credit receiver account
    await ledgerModel.create(
      [
        {
          account: toUserAccount._id,
          type: "Credit",
          amount,
          transaction: transaction._id,
        },
      ],
      { session },
    );

    // 12. Complete transaction
    transaction.status = "Completed";
    await transaction.save({ session });

    await session.commitTransaction();

    return res.status(201).json({
      message: "Initial funds transaction completed successfully",
      transaction,
    });
  } catch (error) {
    await session.abortTransaction();

    console.error("Initial funds transaction error:", error);

    return res.status(500).json({
      message: "Initial funds transaction could not be completed",
    });
  } finally {
    await session.endSession();
  }
}

//! get Transaction History

async function getTransactionHistoryController(req: Request, res: Response) {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized. Please login first.",
      });
    }

    const userAccounts = await accountModel
      .find({ user: userId })
      .select("_id");

    if (userAccounts.length === 0) {
      return res.status(200).json({
        message: "No transaction history found.",
        transactions: [],
      });
    }

    const accountIds = userAccounts.map((account) => account._id);

    const transactions = await transactionModel
      .find({
        $or: [
          { fromAccount: { $in: accountIds } },
          { toAccount: { $in: accountIds } },
        ],
      })
      .populate({
        path: "fromAccount",
        select: "user currency",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .populate({
        path: "toAccount",
        select: "user currency",
        populate: {
          path: "user",
          select: "name email",
        },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Transaction history fetched successfully.",
      totalTransactions: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("Transaction history error:", error);

    return res.status(500).json({
      message: "Unable to fetch transaction history.",
    });
  }
}

export default {
  createTransaction,
  createInitialFundsTransaction,
  getTransactionHistoryController
};
