import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { getJwtSecret } from "@/lib/env";
import { getPreviewStore } from "@/lib/preview-store";
import User from "@/models/User";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid email and password.",
        },
        { status: 400 }
      );
    }

    const email = result.data.email.toLowerCase();
    const password = result.data.password;

    const JWT_SECRET = getJwtSecret();

    let userRecord: {
      id: string;
      name: string;
      email: string;
      passwordHash: string;
      role: "admin" | "user" | "agent";
      status: "active" | "suspended";
      agentApprovalStatus: "not_applicable" | "pending" | "approved" | "rejected";
    } | null = null;

    if (!isMongoConfigured()) {
      const store = getPreviewStore();
      const found = store.users.find((u) => u.email === email);
      if (found) {
        userRecord = {
          id: found._id,
          name: found.name,
          email: found.email,
          passwordHash: found.passwordHash,
          role: found.role,
          status: found.status,
          agentApprovalStatus: found.agentApprovalStatus,
        };
      }
    } else {
      await connectDB();
      const user = await User.findOne({ email }).select("+passwordHash");
      if (user) {
        userRecord = {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          passwordHash: user.passwordHash,
          role: user.role,
          status: user.status,
          agentApprovalStatus: user.agentApprovalStatus,
        };
      }
    }

    if (!userRecord) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    const passwordMatches = await bcrypt.compare(
      password,
      userRecord.passwordHash
    );
    if (!passwordMatches) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    if (userRecord.status !== "active") {
      return NextResponse.json(
        {
          success: false,
          message: "Your account is suspended.",
        },
        { status: 403 }
      );
    }

    // Agents must be approved before they can log in.
    if (
      userRecord.role === "agent" &&
      userRecord.agentApprovalStatus !== "approved"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Your agent account is awaiting approval.",
        },
        { status: 403 }
      );
    }

    const secret = new TextEncoder().encode(JWT_SECRET);
    const token = await new SignJWT({
      role: userRecord.role,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(userRecord.id)
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(secret);

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        role: userRecord.role,
      },
    });

    response.cookies.set({
      name: "plfs_session",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Unable to log in right now.",
      },
      { status: 500 }
    );
  }
}
