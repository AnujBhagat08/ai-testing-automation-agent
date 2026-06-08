import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "../ui/button";
import axios, { AxiosError } from "axios";
import { Input } from "../ui/input";
import { UserDetailContext } from "@/context/UserDetailContext";

type Repo = {
  id: number;
  name: string;
  full_name: string;
  private_: boolean;
  html_url: string;
  description: string;
  updated_at: string;
  language: string;
  owner: {
    login: string;
    avatar_url: string;
  };
  default_branch: string;
};

const RepoDialog = ({
  setRefereshPage,
}: {
  setRefereshPage: (refresh: boolean) => void;
}) => {
  const [reposList, setReposList] = useState<Repo[]>([]);
  const [selectRepo, setSelectRepo] = useState<Repo | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [userDetail] = useContext(UserDetailContext);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    GetRepoList();
  }, []);

  const GetRepoList = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await axios.get("/api/github/repos");
      if (result.data?.error) {
        setError(result.data.error || "Failed to load repositories");
        setReposList([]);
      } else {
        setReposList(result.data);
      }
    } catch (err) {
      let message = "Unable to fetch GitHub repositories. Please try again.";

      if (axios.isAxiosError(err)) {
        const axiosErr = err as AxiosError<any>;
        if (axiosErr.response?.status === 401) {
          message =
            "GitHub authorization failed. Please reconnect your GitHub account.";
        } else if (axiosErr.response?.data?.error) {
          message = axiosErr.response.data.error;
        } else if (axiosErr.message) {
          message = axiosErr.message;
        }
      }

      setError(message);
      setReposList([]);
      console.error("GitHub repo fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRepos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return reposList;
    return reposList.filter((r) => r.full_name.toLowerCase().includes(q));
  }, [searchTerm, reposList]);

  const SaveRepoToDB = async () => {
    if (!selectRepo) return;

    setSaveError(null);

    try {
      const result = await axios.post("/api/user-repo", {
        repoId: Number(selectRepo.id),
        name: selectRepo.name,
        full_name: selectRepo.full_name,
        private_: selectRepo.private_,
        html_url: selectRepo.html_url,
        description: selectRepo.description,
        language: selectRepo.language,
        updatedAt: selectRepo.updated_at,
        ownerLogin: selectRepo.owner.login,
        ownerAvatarUrl: selectRepo.owner.avatar_url,
        defaultBranch: selectRepo.default_branch,
      });

      console.log(result.data);
      setIsOpen(false);
      setRefereshPage(true);
      alert("Repository added to workspace");
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response?.data?.error
          ? err.response.data.error
          : "Failed to add repository. Please try again.";
      setSaveError(message);
      console.error("SaveRepoToDB error:", err);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => setIsOpen(open)}>
      <DialogTrigger asChild>
        <Button>+ Add Repo</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Repository</DialogTitle>
          <DialogDescription>
            Search and select one of your github repositories
          </DialogDescription>
        </DialogHeader>
        <div>
          <Input
            placeholder="Search repositories..."
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {isLoading ? (
            <p className="mt-4 text-sm text-slate-500">
              Loading repositories...
            </p>
          ) : error ? (
            <div className="mt-4 space-y-2">
              <p className="text-sm text-red-500">{error}</p>
              <div className="flex gap-2">
                <Button onClick={GetRepoList}>Retry</Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    window.location.href = "/api/github";
                  }}
                >
                  Reconnect GitHub
                </Button>
              </div>
            </div>
          ) : filteredRepos.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No repositories found.
            </p>
          ) : (
            <ul className="max-h-60 overflow-y-auto ">
              {filteredRepos.map((repo) => (
                <li
                  key={repo.id}
                  className={`p-2 m-2 border-b cursor-pointer hover:bg-gray-100 rounded-xl ${selectRepo?.id == repo.id ? "bg-gray-100" : ""}`}
                  onClick={() => setSelectRepo(repo)}
                >
                  {repo.name}
                </li>
              ))}
            </ul>
          )}
        </div>
        {saveError ? (
          <p className="mt-4 text-sm text-red-500">{saveError}</p>
        ) : null}
        <DialogFooter className="gap-5">
          <DialogClose>Cancel</DialogClose>
          <Button onClick={SaveRepoToDB} disabled={!selectRepo}>
            Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RepoDialog;
