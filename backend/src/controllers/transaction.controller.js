import prisma from "../database/prisma.js";
import crypto from "node:crypto";

// ==========================================
// HELPER: VALIDATE AND NORMALIZE MONEY
// ==========================================

const normalizeAmount = (amount) => {
  if (
    amount === undefined ||
    amount === null ||
    !/^\d{1,13}(\.\d{1,2})?$/.test(String(amount))
  ) {
    return null;
  }

  const [rupees, paise = ""] = String(amount).split(".");

  const amountInPaise =
    BigInt(rupees) * 100n + BigInt((paise + "00").slice(0, 2));

  if (amountInPaise <= 0n) {
    return null;
  }

  const amountForDb =
    `${amountInPaise / 100n}.` +
    `${(amountInPaise % 100n).toString().padStart(2, "0")}`;

  return {
    amountInPaise,
    amountForDb,
  };
};

// ==========================================
// 1. DEMO DEPOSIT
// ==========================================

export const depositMoney = async (req, res) => {
  try {
    const { amount } = req.body;

    const normalizedAmount = normalizeAmount(amount);

    if (!normalizedAmount) {
      return res.status(400).json({
        message: "Enter a valid positive amount with at most 2 decimal places",
      });
    }

    const { amountForDb } = normalizedAmount;

    const wallet = await prisma.wallet.findUnique({
      where: {
        userId: req.user.userId,
      },
    });

    if (!wallet) {
      return res.status(404).json({
        message: "Wallet not found",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: {
          id: wallet.id,
        },
        data: {
          balance: {
            increment: amountForDb,
          },
        },
      });

      const transaction = await tx.walletTransaction.create({
        data: {
          type: "DEPOSIT",
          amount: amountForDb,
          status: "COMPLETED",
          description: "Demo wallet deposit",
          walletId: wallet.id,
        },
      });

      // Double-entry ledger:
      // Wallet receives money (CREDIT).
      // Clearing account provides money (DEBIT).

      await tx.ledgerEntry.createMany({
        data: [
          {
            walletTransactionId: transaction.id,
            walletId: wallet.id,
            accountType: "WALLET",
            entryType: "CREDIT",
            amount: amountForDb,
          },
          {
            walletTransactionId: transaction.id,
            walletId: null,
            accountType: "CLEARING",
            entryType: "DEBIT",
            amount: amountForDb,
          },
        ],
      });

      return {
        updatedWallet,
        transaction,
      };
    });

    return res.status(201).json({
      message: "Demo deposit successful",
      balance: result.updatedWallet.balance.toString(),
      transaction: result.transaction,
    });
  } catch (error) {
    console.error("Deposit error:", error);

    return res.status(500).json({
      message: "Deposit failed",
    });
  }
};

// ==========================================
// 2. TRANSACTION HISTORY
// ==========================================

export const getTransactions = async (req, res) => {
  try {
    const wallet = await prisma.wallet.findUnique({
      where: {
        userId: req.user.userId,
      },
    });

    if (!wallet) {
      return res.status(404).json({
        message: "Wallet not found",
      });
    }

    const transactions = await prisma.walletTransaction.findMany({
      where: {
        walletId: wallet.id,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      message: "Transaction history fetched successfully",
      transactions,
    });
  } catch (error) {
    console.error("Transaction history error:", error);

    return res.status(500).json({
      message: "Failed to fetch transactions",
    });
  }
};

// ==========================================
// 3. WALLET TRANSFER WITH IDEMPOTENCY
// ==========================================

export const transferMoney = async (req, res) => {
  try {
    const { receiverEmail, amount } = req.body;

    // STEP 1: Read idempotency key

    const idempotencyKey = (req.headers["idempotency-key"] || "").trim();

    // STEP 2: Validate receiver email

    if (
      typeof receiverEmail !== "string" ||
      !receiverEmail.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(receiverEmail.trim())
    ) {
      return res.status(400).json({
        message: "Enter a valid receiver email",
      });
    }

    // STEP 3: Validate amount

    const normalizedAmount = normalizeAmount(amount);

    if (!normalizedAmount) {
      return res.status(400).json({
        message: "Enter a valid positive amount with at most 2 decimal places",
      });
    }

    const { amountForDb } = normalizedAmount;

    // STEP 4: Validate idempotency key

    if (idempotencyKey.length < 8 || idempotencyKey.length > 128) {
      return res.status(400).json({
        message: "A valid Idempotency-Key header is required",
      });
    }

    // STEP 5: Normalize receiver email

    const normalizedEmail = receiverEmail.trim().toLowerCase();

    // STEP 6: Generate request hash

    const requestHash = crypto
      .createHash("sha256")
      .update(
        JSON.stringify({
          receiverEmail: normalizedEmail,
          amount: amountForDb,
        }),
      )
      .digest("hex");

    // STEP 7: Check existing idempotency record

    const existingKey = await prisma.idempotencyKey.findFirst({
      where: {
        userId: req.user.userId,
        key: idempotencyKey,
      },
    });

    if (existingKey) {
      if (existingKey.requestHash !== requestHash) {
        return res.status(409).json({
          message: "Idempotency key already used with different request data",
        });
      }

      if (existingKey.status === "COMPLETED" && existingKey.response) {
        return res.status(200).json(existingKey.response);
      }

      return res.status(409).json({
        message: "This request is already being processed",
      });
    }

    // STEP 8: Find receiver and receiver wallet

    const receiver = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      include: {
        wallet: true,
      },
    });

    if (!receiver || !receiver.wallet) {
      return res.status(404).json({
        message: "Receiver wallet not found",
      });
    }

    // STEP 9: Find sender wallet

    const senderWallet = await prisma.wallet.findUnique({
      where: {
        userId: req.user.userId,
      },
    });

    if (!senderWallet) {
      return res.status(404).json({
        message: "Sender wallet not found",
      });
    }

    // STEP 10: Find sender details

    const senderUser = await prisma.user.findUnique({
      where: {
        id: req.user.userId,
      },
      select: {
        name: true,
        email: true,
      },
    });

    if (!senderUser) {
      return res.status(404).json({
        message: "Sender account not found",
      });
    }

    // STEP 11: Prevent self-transfer

    if (senderWallet.id === receiver.wallet.id) {
      return res.status(400).json({
        message: "You cannot transfer money to yourself",
      });
    }

    // STEP 12: Atomic database transaction

    const result = await prisma.$transaction(async (tx) => {
      // Create idempotency record

      const idempotencyRecord = await tx.idempotencyKey.create({
        data: {
          key: idempotencyKey,
          userId: req.user.userId,
          requestHash,
          status: "PROCESSING",
        },
      });

      // Lock both wallets to prevent concurrent transfers

      await tx.$queryRaw`
        SELECT id
        FROM Wallet
        WHERE id IN (${senderWallet.id}, ${receiver.wallet.id})
        ORDER BY id
        FOR UPDATE
      `;

      // Fetch latest balances after locking

      const sender = await tx.wallet.findUnique({
        where: {
          id: senderWallet.id,
        },
      });

      const receiverWallet = await tx.wallet.findUnique({
        where: {
          id: receiver.wallet.id,
        },
      });

      if (!sender || !receiverWallet) {
        throw new Error("WALLET_NOT_FOUND");
      }

      // Check sufficient balance

      if (sender.balance.lessThan(amountForDb)) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      // Deduct from sender

      const updatedSender = await tx.wallet.update({
        where: {
          id: sender.id,
        },
        data: {
          balance: {
            decrement: amountForDb,
          },
        },
      });

      // Credit receiver

      const updatedReceiver = await tx.wallet.update({
        where: {
          id: receiverWallet.id,
        },
        data: {
          balance: {
            increment: amountForDb,
          },
        },
      });

      // Save sender transaction
      // Store receiver details for Pay Again.

      const senderTransaction = await tx.walletTransaction.create({
        data: {
          type: "TRANSFER_SENT",
          amount: amountForDb,
          status: "COMPLETED",
          description: `Transfer to ${receiver.email}`,
          counterpartyName: receiver.name,
          counterpartyEmail: receiver.email,
          walletId: sender.id,
        },
      });

      // Save receiver transaction
      // Store sender details for transaction history.

      const receiverTransaction = await tx.walletTransaction.create({
        data: {
          type: "TRANSFER_RECEIVED",
          amount: amountForDb,
          status: "COMPLETED",
          description: `Transfer from ${senderUser.name}`,
          counterpartyName: senderUser.name,
          counterpartyEmail: senderUser.email,
          walletId: receiverWallet.id,
        },
      });

      // STEP 13: Create double-entry ledger records

      await tx.ledgerEntry.createMany({
        data: [
          {
            walletTransactionId: senderTransaction.id,
            walletId: sender.id,
            accountType: "WALLET",
            entryType: "DEBIT",
            amount: amountForDb,
          },
          {
            walletTransactionId: receiverTransaction.id,
            walletId: receiverWallet.id,
            accountType: "WALLET",
            entryType: "CREDIT",
            amount: amountForDb,
          },
        ],
      });

      // STEP 14: Prepare API response

      const responseData = {
        message: "Money transferred successfully",
        amount: amountForDb,
        senderBalance: updatedSender.balance.toString(),
        receiverBalance: updatedReceiver.balance.toString(),
        receiver: {
          name: receiver.name,
          email: receiver.email,
        },
      };

      // STEP 15: Mark idempotency record as completed

      await tx.idempotencyKey.update({
        where: {
          id: idempotencyRecord.id,
        },
        data: {
          status: "COMPLETED",
          response: responseData,
        },
      });

      return responseData;
    });

    return res.status(200).json(result);
  } catch (error) {
    // Insufficient balance

    if (error.message === "INSUFFICIENT_BALANCE") {
      return res.status(400).json({
        message: "Insufficient wallet balance",
      });
    }

    // Wallet not found

    if (error.message === "WALLET_NOT_FOUND") {
      return res.status(404).json({
        message: "Wallet not found",
      });
    }

    // Handle simultaneous requests using the same idempotency key

    if (error.code === "P2002") {
      try {
        const existingKey = await prisma.idempotencyKey.findFirst({
          where: {
            userId: req.user.userId,
            key: (req.headers["idempotency-key"] || "").trim(),
          },
        });

        if (existingKey) {
          const normalizedAmount = normalizeAmount(amount);

          const retryHash = crypto
            .createHash("sha256")
            .update(
              JSON.stringify({
                receiverEmail: String(receiverEmail).trim().toLowerCase(),
                amount: normalizedAmount?.amountForDb,
              }),
            )
            .digest("hex");

          if (existingKey.requestHash !== retryHash) {
            return res.status(409).json({
              message:
                "Idempotency key already used with different request data",
            });
          }

          if (existingKey.status === "COMPLETED" && existingKey.response) {
            return res.status(200).json(existingKey.response);
          }
        }
      } catch (retryError) {
        console.error("Idempotency retry error:", retryError);
      }
    }

    console.error("Transfer error:", error);

    return res.status(500).json({
      message: "Transfer failed",
    });
  }
};
