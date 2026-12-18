import { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { getJwtSecret } from "@/lib/env";
import { getPreviewStore } from "@/lib/preview-store";
import User, { type IUser, type UserRole } from "@/models/User";

type AuthenticatedUserPayload = {
  _id: { toString(): string };
  name: string;
  email: string;
  role: UserRole;
  status: IUser["status"];
  agentApprovalStatus: IUser["agentApprovalStatus"];
};

type AuthResult =
  | { success: true; user: AuthenticatedUserPayload }
  | { success: false; status: 401 | 403; message: string };

export async function getAuthenticatedUser(
  request: NextRequest
): Promise<AuthResult> {
  const token = request.cookies.get("plfs_session")?.value;

  if (!token) {
    return {
      success: false,
      status: 401,
      message: "Authentication required.",
    };
  }

  const jwtSecret = getJwtSecret();

  let userId: string;
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(jwtSecret),
      { algorithms: ["HS256"] }
    );

    if (typeof payload.sub !== "string") {
      return {
        success: false,
        status: 401,
        message: "Invalid session.",
      };
    }

    userId = payload.sub;
  } catch {
    return {
      success: false,
      status: 401,
      message: "Invalid or expired session.",
    };
  }

  if (!isMongoConfigured()) {
    const store = getPreviewStore();
    const user = store.users.find((u) => u._id === userId);
    if (!user) {
      return {
        success: false,
        status: 401,
        message: "Account not found.",
      };
    }
    if (user.status !== "active") {
      return {
        success: false,
        status: 403,
        message: "Account is suspended.",
      };
    }
    if (user.role === "agent" && user.agentApprovalStatus !== "approved") {
      return {
        success: false,
        status: 403,
        message: "Agent approval is pending.",
      };
    }
    return {
      success: true,
      user: {
        _id: { toString: () => user._id },
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        agentApprovalStatus: user.agentApprovalStatus,
      },
    };
  }

  await connectDB();

  const user = await User.findById(userId);
  if (!user) {
    return {
      success: false,
      status: 401,
      message: "Account not found.",
    };
  }

  if (user.status !== "active") {
    return {
      success: false,
      status: 403,
      message: "Account is suspended.",
    };
  }

  if (user.role === "agent" && user.agentApprovalStatus !== "approved") {
    return {
      success: false,
      status: 403,
      message: "Agent approval is pending.",
    };
  }

  return { success: true, user };
}

export function hasRole(role: UserRole, allowedRoles: UserRole[]): boolean {
  return allowedRoles.includes(role);
}
