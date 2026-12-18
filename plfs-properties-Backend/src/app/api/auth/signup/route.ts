
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

// Validate customer signup data before processing the request.
const signupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  try {
    // Parse and validate the incoming request body.
    const body: unknown = await request.json();
    const result = signupSchema.safeParse(body);

    // Return validation errors if submitted data is invalid.
    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Please check your signup details.",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    // Normalize customer details before database operations.
    const name = result.data.name;
    const email = result.data.email.toLowerCase();
    const password = result.data.password;

    // Establish MongoDB connection.
    await connectDB();

    // Check whether an account with this email already exists.
    const existingUser = await User.findOne({ email }).lean();

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "An account with this email already exists.",
        },
        { status: 409 }
      );
    }

    // Hash the password before storing it in the database.
    const passwordHash = await bcrypt.hash(password, 12);

    // Create a new customer account and grant the one-time free trial.
    const user = await User.create({
      name,
      email,
      passwordHash,

      // Public signup always creates a customer account.
      role: "user",
      status: "active",
      emailVerified: false,
      agentApprovalStatus: "not_applicable",

      // Grant two free contact unlock credits.
      freeTrialCredits: 2,

      // Permanently record that the free trial has been granted.
      freeTrialUsed: true,

      // Record the initial free trial grant date.
      freeTrialGrantedAt: new Date(),
    });

    // Return safe account details without exposing password information.
    return NextResponse.json(
      {
        success: true,
        message:
          "Account created successfully. You received 2 free contact credits!",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          freeTrialCredits: user.freeTrialCredits,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    // Handle duplicate email errors from concurrent signup requests.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "An account with this email already exists.",
        },
        { status: 409 }
      );
    }

    // Log unexpected errors for debugging.
    console.error("Signup error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create account right now.",
      },
      { status: 500 }
    );
  }
}
