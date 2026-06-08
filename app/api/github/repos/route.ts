import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("gh_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allRepos = [];

  let page = 1;
  while (true) {
    const res = await fetch(
      `https://api.github.com/user/repos?per_page=100&page=${page}&sort=updated`,
      {
        headers: {
          Authorization: `token ${token}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "TubeGuruji",
        },
      },
    );

    if (!res.ok) {
      const errorBody = await res.text();
      const errorMessage =
        res.status === 401
          ? "GitHub authorization failed. Please reconnect your GitHub account."
          : "Failed to fetch GitHub repositories.";

      return NextResponse.json(
        { error: errorMessage, details: errorBody },
        { status: res.status },
      );
    }

    const repos = await res.json();
    if (!Array.isArray(repos) || repos.length === 0) {
      break;
    }

    allRepos.push(...repos);
    page++;
  }

  return NextResponse.json(
    allRepos.map((r) => ({
      id: r.id,
      name: r.name,
      full_name: r.full_name,
      private_: r.private,
      html_url: r.html_url,
      description: r.description,
      updated_at: r.updated_at,
      language: r.language,
      owner: {
        login: r.owner.login,
        avatar_url: r.owner.avatar_url,
      },
      default_branch: r.default_branch,
    })),
  );
}
