
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import { authorizeRoles } from "@/lib/authorization";
import Property from "@/models/Property";
import User from "@/models/User";
import Subscription from "@/models/Subscription";
import ContactUnlock from "@/models/ContactUnlock";

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string = "REQUEST_ERROR",
    public action?: {
      label: string;
      url: string;
    }
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type UnlockResult = {
  agentName: string;
  agentPhone: string;
  unlockType: "free_trial" | "paid_subscription";
  alreadyUnlocked: boolean;
  remainingFreeCredits: number;
  remainingSubscriptionCredits: number | null;
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  let session: mongoose.ClientSession | null = null;

  try {
    // Only authenticated customers can unlock contacts.
    const auth = await authorizeRoles(request, ["user"]);

    if (!auth.authorized) {
      return auth.response;
    }

    const { id: propertyId } = await context.params;

    if (!mongoose.isValidObjectId(propertyId)) {
      throw new ApiError(
        "Invalid property ID.",
        400,
        "INVALID_PROPERTY_ID"
      );
    }

    session = await mongoose.startSession();

    const customerId = auth.user._id;
    const now = new Date();

    const result = await session.withTransaction(
      async (): Promise<UnlockResult> => {
        // Find published property.
        const property = await Property.findOne({
          _id: propertyId,
          status: "published",
        })
          .session(session!)
          .lean();

        if (!property) {
          throw new ApiError(
            "This property is unavailable or no longer listed.",
            404,
            "PROPERTY_NOT_FOUND"
          );
        }

        // Check existing unlock BEFORE checking agent availability.
        // An already-unlocked customer should retain access.
        const existingUnlock = await ContactUnlock.findOne({
          user: customerId,
          property: property._id,
        })
          .session(session!)
          .lean();

        if (existingUnlock) {
          const [customer, activeSubscription] = await Promise.all([
            User.findById(customerId)
              .select("freeTrialCredits")
              .session(session!)
              .lean(),

            Subscription.findOne({
              user: customerId,
              status: "active",
              paymentStatus: "paid",
              startsAt: { $lte: now },
              expiresAt: { $gt: now },
            })
              .sort({ expiresAt: 1 })
              .select("remainingCredits")
              .session(session!)
              .lean(),
          ]);

          const agent = await User.findOne({
            _id: existingUnlock.agent,
            role: "agent",
          })
            .select("name phone")
            .session(session!)
            .lean();

          if (!agent?.phone) {
            throw new ApiError(
              "This property's contact details are temporarily unavailable. Please contact support.",
              409,
              "AGENT_CONTACT_UNAVAILABLE"
            );
          }

          return {
            agentName: agent.name,
            agentPhone: agent.phone,
            unlockType: existingUnlock.unlockType,
            alreadyUnlocked: true,
            remainingFreeCredits: customer?.freeTrialCredits ?? 0,
            remainingSubscriptionCredits:
              activeSubscription?.remainingCredits ?? null,
          };
        }

        // Find active and approved assigned agent.
        const agent = await User.findOne({
          _id: property.agent,
          role: "agent",
          status: "active",
          agentApprovalStatus: "approved",
        })
          .select("name phone")
          .session(session!)
          .lean();

        if (!agent) {
          throw new ApiError(
            "The agent assigned to this property is currently unavailable. Please explore other properties.",
            409,
            "AGENT_UNAVAILABLE"
          );
        }

        if (!agent.phone) {
          throw new ApiError(
            "Contact details for this property are temporarily unavailable. Please explore other properties or try again later.",
            409,
            "AGENT_CONTACT_UNAVAILABLE"
          );
        }

        // Priority 1: Consume free trial credits first.
        const freeCreditUpdate = await User.findOneAndUpdate(
          {
            _id: customerId,
            role: "user",
            status: "active",
            freeTrialCredits: { $gt: 0 },
          },
          {
            $inc: { freeTrialCredits: -1 },
          },
          {
            returnDocument: "after",
            session,
          }
        )
          .select("freeTrialCredits")
          .lean();

        if (freeCreditUpdate) {
          await ContactUnlock.create(
            [
              {
                user: customerId,
                property: property._id,
                agent: agent._id,
                unlockType: "free_trial",
                creditsDeducted: 1,
              },
            ],
            { session }
          );

          return {
            agentName: agent.name,
            agentPhone: agent.phone,
            unlockType: "free_trial",
            alreadyUnlocked: false,
            remainingFreeCredits: freeCreditUpdate.freeTrialCredits,
            remainingSubscriptionCredits: null,
          };
        }

        // Priority 2: Consume the earliest-expiring paid subscription.
        const subscription = await Subscription.findOneAndUpdate(
          {
            user: customerId,
            status: "active",
            paymentStatus: "paid",
            startsAt: { $lte: now },
            expiresAt: { $gt: now },
            remainingCredits: { $gt: 0 },
          },
          {
            $inc: { remainingCredits: -1 },
          },
          {
            returnDocument: "after",
            sort: { expiresAt: 1 },
            session,
          }
        )
          .select("remainingCredits")
          .lean();

        if (!subscription) {
          throw new ApiError(
            "You don't have enough contact unlock credits to access this agent's details. Explore our subscription plans to unlock property contacts.",
            402,
            "INSUFFICIENT_CREDITS",
            {
              label: "Explore Subscription Plans",
              url: "/plans",
            }
          );
        }

        // Record paid unlock in the same transaction.
        await ContactUnlock.create(
          [
            {
              user: customerId,
              property: property._id,
              agent: agent._id,
              subscription: subscription._id,
              unlockType: "paid_subscription",
              creditsDeducted: 1,
            },
          ],
          { session }
        );

        const customer = await User.findById(customerId)
          .select("freeTrialCredits")
          .session(session!)
          .lean();

        return {
          agentName: agent.name,
          agentPhone: agent.phone,
          unlockType: "paid_subscription",
          alreadyUnlocked: false,
          remainingFreeCredits: customer?.freeTrialCredits ?? 0,
          remainingSubscriptionCredits: subscription.remainingCredits,
        };
      }
    );

    if (!result) {
      throw new ApiError(
        "We couldn't complete your contact unlock. Please try again.",
        500,
        "UNLOCK_FAILED"
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: result.alreadyUnlocked
          ? "You have already unlocked this property's contact details."
          : "Property contact unlocked successfully.",
        unlock: {
          agentName: result.agentName,
          agentPhone: result.agentPhone,
          unlockType: result.unlockType,
          alreadyUnlocked: result.alreadyUnlocked,
          remainingFreeCredits: result.remainingFreeCredits,
          remainingSubscriptionCredits:
            result.remainingSubscriptionCredits,
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        {
          success: false,
          code: error.code,
          message: error.message,
          ...(error.action ? { action: error.action } : {}),
        },
        { status: error.status }
      );
    }

    // Handle duplicate unlock safely.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          code: "PROPERTY_ALREADY_UNLOCKED",
          message:
            "You have already unlocked this property's contact details. Please refresh the page.",
        },
        { status: 409 }
      );
    }

    console.error("Contact unlock error:", error);

    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_SERVER_ERROR",
        message:
          "Something went wrong while unlocking the contact. Please try again later.",
      },
      { status: 500 }
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
