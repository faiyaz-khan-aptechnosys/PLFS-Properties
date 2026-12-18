
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import Razorpay from "razorpay";

import { connectDB } from "@/lib/db";
import { authorizeRoles } from "@/lib/authorization";

import SubscriptionPlan from "@/models/SubscriptionPlan";
import Payment from "@/models/Payment";

export async function POST(request: NextRequest) {
  try {
    const auth = await authorizeRoles(request, ["user"]);

    if (!auth.authorized) {
      return auth.response;
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          success: false,
          message: "Razorpay credentials are not configured.",
        },
        { status: 503 }
      );
    }

    await connectDB();

    const body = await request.json().catch(() => null);

    if (
      !body ||
      typeof body.planId !== "string" ||
      !mongoose.isValidObjectId(body.planId)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid subscription plan ID is required.",
        },
        { status: 400 }
      );
    }

    const plan = await SubscriptionPlan.findOne({
      _id: body.planId,
      isActive: true,
    }).lean();

    if (!plan) {
      return NextResponse.json(
        {
          success: false,
          message: "Subscription plan not found or inactive.",
        },
        { status: 404 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const payment = await Payment.create({
      user: auth.user._id,
      plan: plan._id,
      planSnapshot: {
        code: plan.code,
        name: plan.name,
        pricePaise: plan.pricePaise,
        contactCredits: plan.contactCredits,
        validityDays: plan.validityDays,
      },
      amountPaise: plan.pricePaise,
      currency: "INR",
      provider: "razorpay",
      status: "created",
    });

    try {
      const order = await razorpay.orders.create({
        amount: payment.amountPaise,
        currency: payment.currency,
        receipt: payment._id.toString(),
        notes: {
          paymentRecordId: payment._id.toString(),
          customerId: auth.user._id.toString(),
          planCode: plan.code,
        },
      });

      payment.razorpayOrderId = order.id;
      await payment.save();

      return NextResponse.json(
        {
          success: true,
          message: "Razorpay order created successfully.",
          payment: {
            paymentRecordId: payment._id,
            orderId: order.id,
            keyId,
            amount: order.amount,
            currency: order.currency,
            plan: payment.planSnapshot,
          },
        },
        { status: 201 }
      );
    } catch (error) {
      payment.status = "failed";
      payment.failureReason = "Razorpay order creation failed.";
      await payment.save();
      throw error;
    }
  } catch (error) {
    console.error("Create Razorpay order error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create Razorpay order.",
      },
      { status: 500 }
    );
  }
}
