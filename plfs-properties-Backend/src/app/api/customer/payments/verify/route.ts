
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "crypto";

import { connectDB } from "@/lib/db";
import { authorizeRoles } from "@/lib/authorization";

import Payment from "@/models/Payment";
import Subscription from "@/models/Subscription";

export async function POST(request: NextRequest) {
  try {
    // 1. Customer authentication
    const auth = await authorizeRoles(request, ["user"]);

    if (!auth.authorized) {
      return auth.response;
    }

    // 2. Check Razorpay credentials
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment verification is not configured yet.",
        },
        { status: 503 }
      );
    }

    await connectDB();

    // 3. Validate request body
    const body = await request.json().catch(() => null);

    const {
      paymentRecordId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body || {};

    if (
      !mongoose.isValidObjectId(paymentRecordId) ||
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment verification details.",
        },
        { status: 400 }
      );
    }

    // 4. Find payment belonging to authenticated customer
    const existingPayment = await Payment.findOne({
      _id: paymentRecordId,
      user: auth.user._id,
    });

    if (!existingPayment) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment record not found.",
        },
        { status: 404 }
      );
    }

    // 5. Idempotency: already processed payments
    if (existingPayment.status === "paid") {
      return NextResponse.json({
        success: true,
        message: "Payment has already been verified.",
        subscriptionId: existingPayment.subscription,
        alreadyProcessed: true,
      });
    }

    if (
      existingPayment.status !== "created" &&
      existingPayment.status !== "authorized"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This payment cannot be verified.",
        },
        { status: 409 }
      );
    }

    // 6. Match Razorpay order with our payment record
    if (
      !existingPayment.razorpayOrderId ||
      existingPayment.razorpayOrderId !== razorpay_order_id
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Payment order does not match our records.",
        },
        { status: 400 }
      );
    }

    // 7. Verify Razorpay checkout signature
    const expectedSignature = createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid payment signature.",
        },
        { status: 400 }
      );
    }

    // 8. Fetch payment and order directly from Razorpay
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const [razorpayPayment, razorpayOrder] = await Promise.all([
      razorpay.payments.fetch(razorpay_payment_id),
      razorpay.orders.fetch(razorpay_order_id),
    ]);

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      razorpayPayment.status !== "captured" ||
      razorpayPayment.amount !== existingPayment.amountPaise ||
      razorpayPayment.currency !== existingPayment.currency ||
      razorpayOrder.amount !== existingPayment.amountPaise ||
      razorpayOrder.currency !== existingPayment.currency
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Payment amount, currency, order, or capture status could not be verified.",
        },
        { status: 400 }
      );
    }

    // 9. Atomically mark payment paid and activate subscription
    const session = await mongoose.startSession();

    let activatedSubscriptionId: mongoose.Types.ObjectId | null = null;

    try {
      await session.withTransaction(async () => {
        const payment = await Payment.findOne({
          _id: paymentRecordId,
          user: auth.user._id,
        }).session(session);

        if (!payment) {
          throw new Error("PAYMENT_NOT_FOUND");
        }

        // Protect against concurrent or repeated verification
        if (payment.status === "paid") {
          activatedSubscriptionId =
            payment.subscription as mongoose.Types.ObjectId;
          return;
        }

        if (
          payment.status !== "created" &&
          payment.status !== "authorized"
        ) {
          throw new Error("PAYMENT_NOT_VERIFIABLE");
        }

        if (
          payment.razorpayOrderId !== razorpay_order_id ||
          payment.amountPaise !== razorpayPayment.amount
        ) {
          throw new Error("PAYMENT_DETAILS_MISMATCH");
        }

        const now = new Date();

        const expiresAt = new Date(
          now.getTime() +
            payment.planSnapshot.validityDays * 24 * 60 * 60 * 1000
        );

        const [subscription] = await Subscription.create(
          [
            {
              user: payment.user,
              plan: payment.plan,
              planSnapshot: payment.planSnapshot,
              totalCredits: payment.planSnapshot.contactCredits,
              remainingCredits: payment.planSnapshot.contactCredits,
              startsAt: now,
              expiresAt,
              status: "active",
              paymentStatus: "paid",
              paymentReference: razorpay_payment_id,
            },
          ],
          { session }
        );

        payment.status = "paid";
        payment.razorpayPaymentId = razorpay_payment_id;
        payment.subscription = subscription._id;
        payment.verifiedAt = now;

        await payment.save({ session });

        activatedSubscriptionId = subscription._id;
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified and subscription activated successfully.",
      subscriptionId: activatedSubscriptionId,
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to verify payment.",
      },
      { status: 500 }
    );
  }
}
