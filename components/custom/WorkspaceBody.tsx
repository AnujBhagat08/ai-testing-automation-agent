"use client";
import { UserDetailContext } from "@/context/UserDetailContext";
import Image from "next/image";
import { useContext, useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import EmptyWorkspace from "./EmptyWorkspace";
import axios from "axios";
import RepoDialog from "../custom/RepoDialog";

function WorkspaceBody() {
  const [userDetail] = useContext(UserDetailContext);
  const [savedRepos, setSavedRepos] = useState<any[]>([]);
  const [refresh, setRefresh] = useState(false);

  useEffect(() => {
    GetGithubUserToken();
  }, []);

  useEffect(() => {
    if (!userDetail?.id) return;
    fetchSavedRepos();
  }, [userDetail?.id, refresh]);

  const [token, setToken] = useState("");
  const GetGithubUserToken = async () => {
    try {
      const result = await axios.get("/api/github/token");
      setToken(result.data.token || "");
    } catch (error) {
      console.warn("GitHub token fetch failed", error);
      setToken("");
    }
  };

  const fetchSavedRepos = async () => {
    try {
      const result = await axios.get(`/api/user-repo?userId=${userDetail.id}`);
      setSavedRepos(result.data);
    } catch (error) {
      console.error("Failed to load saved repos", error);
    }
  };

  const OnAddRepo = async () => {
    window.location.href = "/api/github";
  };

  const refreshRepoList = () => {
    setRefresh((prev) => !prev);
  };

  return (
    <div>
      <div className="flex justify-between items-center">
        <h2 className="text-4xl font-medium">Workspace</h2>
        <h2 className="text-blue-800 bg-blue-100 px-2 rounded-lg ">
          Remaining Credits: {userDetail?.credits}
        </h2>
      </div>

      <Card
        className={
          "mt-5 flex justify-between items-center p-4 border rounded-lg"
        }
      >
        <div className="flex items-center gap-5">
          <Image src={"/github.png"} alt="Github Logo" width={40} height={40} />
          <h2 className="text-lg">Connect Github & Add Repository</h2>
        </div>
        <div>
          {!token ? (
            <Button onClick={OnAddRepo}>Setup</Button>
          ) : (
            <RepoDialog setRefereshPage={refreshRepoList} />
          )}
        </div>
      </Card>

      <Card className="mt-10 ">
        <CardContent>
          {savedRepos.length === 0 ? (
            <EmptyWorkspace />
          ) : (
            <div className="space-y-4">
              {savedRepos.map((repo) => (
                <div key={repo.id} className="p-4 border rounded-lg">
                  <h3 className="text-xl font-semibold">{repo.name}</h3>
                  <p className="text-sm text-slate-600">
                    {repo.description || "No description"}
                  </p>
                  <div className="mt-2 text-xs text-slate-500">
                    <span className="mr-4">
                      Default branch: {repo.defaultBranch}
                    </span>
                    <span>Private: {repo.private === 1 ? "Yes" : "No"}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default WorkspaceBody;
