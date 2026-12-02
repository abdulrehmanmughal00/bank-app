import type { Request, Response } from "express";
import accountModel from "../models/account.model.js";
import userModel from "../models/user.model.js";

async function createAccount(req: Request, res: Response) {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({
      message: "Unauthorized. Please login.",
    });
  }

  try {
    const user = await userModel.findById(userId).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }
    const existingAccount = await accountModel.findOne({
      user: user._id,
    });

    if (existingAccount) {
      return res.status(409).json({
        message: "Account already exists.",
      });
    }
    const createdAccount = await accountModel.create({
      user: user._id,
    });

    const account = await accountModel
      .findById(createdAccount._id)
      .populate("user", "name email");

    return res.status(201).json({
      message: "Account created successfully.",
      account,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Account already exists.",
      });
    }

    console.log("account create error !!!", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
}

async function getAccountController(req: Request, res: Response) {
  if (!req.userId) {
    return res.status(401).json({
      message: "Unauthorized. Please login.",
    });
  }
  const getAccounts = await accountModel.find({ user: req.userId });

  res.status(200).json({
    message: "accounts fetched sucessfully",
    accounts: getAccounts,
  });
}

async function getAccountBalance(req: Request, res: Response) {
  const { accountId } = req.params;
  const user = req.userId;
  console.log("Logged in user:", user);
  console.log("Requested account:", accountId);
  if (!user) {
    return res.status(401).json({
      message: "Unauthorized. Please login.",
    });
  }
  const account = await accountModel.findOne({
    user: user,
    _id: accountId,
  });

  if (!account) {
    return res.status(404).json({ message: "account not found " });
  }

  const balance = await account.getBalance();

  res
    .status(200)
    .json({ message: "balance fetched sucessfully", balance: balance });
}

export default { createAccount, getAccountController, getAccountBalance };
