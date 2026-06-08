import { db, users } from "@/db";
import { repositories } from "@/db/schema";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId");

  const result = userId
    ? await db
        .select()
        .from(repositories)
        .where(eq(repositories.userId, Number(userId)))
    : await db.select().from(repositories);

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser?.primaryEmailAddress?.emailAddress) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to save repositories." },
        { status: 401 },
      );
    }

    const email = clerkUser.primaryEmailAddress.emailAddress;
    let userRow = await db.select().from(users).where(eq(users.email, email));

    if (userRow.length === 0) {
      const newUser = await db
        .insert(users)
        .values({
          email,
          name: clerkUser.fullName ?? "New User",
        })
        .returning();
      userRow = newUser;
    }

    const userId = userRow[0].id;

    const {
      repoId,
      name,
      full_name,
      private_: privateFlag,
      html_url,
      description,
      updated_at,
      ownerLogin,
      ownerAvatarUrl,
      defaultBranch,
    } = await request.json();

    const repoIdNumber = Number(repoId);

    if (
      !repoIdNumber ||
      !name ||
      !full_name ||
      !html_url ||
      !ownerLogin ||
      !ownerAvatarUrl ||
      !defaultBranch
    ) {
      return NextResponse.json(
        {
          error: "Missing repository data. Please select a repository again.",
        },
        { status: 400 },
      );
    }

    const result = await db
      .insert(repositories)
      .values({
        userId,
        repoId: repoIdNumber,
        name,
        fullName: full_name,
        private: privateFlag ? 1 : 0,
        htmlUrl: html_url,
        description,
        ownerLogin,
        ownerAvatarUrl,
        defaultBranch,
      })
      .returning();

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("/api/user-repo POST error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error while saving repository.",
      },
      { status: 500 },
    );
  }
}
