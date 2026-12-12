import { Box, Button, Callout, Field, Flex, TextField, VStack } from "@working-cv/design-system";
import { useEffect, useRef, useState } from "react";
import {
  fetchGitHubRepositories,
  GitHubRepositoryError,
  repositoryToProject,
  type GitHubRepository,
} from "~/lib/github-repositories";
import { m } from "~/paraglide/messages";
import { ImportSelectionItem } from "./import-selection-item";
import { ProfileImportDialog, type ProfileImportProps } from "./profile-import-dialog";

export function GitHubProjectImport({ onImport }: ProfileImportProps) {
  const request = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  function replaceSearch(next: AbortController | null) {
    request.current?.abort();
    request.current = next;
    setLoading(next !== null);
    setError(null);
    setRepositories([]);
    setSelected(new Set());
  }

  return (
    <>
      <div
        className="flex flex-wrap items-center justify-between gap-dimension-3 max-sm:flex-col max-sm:items-start"
        data-dashboard-settings-row=""
      >
        <Box className="min-w-0 flex-1">
          <p className="text-label font-medium">{m.profile_form_github_title()}</p>
          <p className="mt-dimension-1 text-body-small text-foreground-muted">
            {m.profile_form_github_description()}
          </p>
        </Box>
        <Button disabled={!onImport} onClick={() => setOpen(true)} type="button" variant="outline">
          {m.profile_form_github_action()}
        </Button>
      </div>
      <ProfileImportDialog
        closeLabel={m.profile_form_github_review_close()}
        description={m.profile_form_github_review_description()}
        onClose={() => {
          replaceSearch(null);
          setUsername("");
          setOpen(false);
        }}
        onSubmit={
          onImport && !loading
            ? () =>
                onImport({
                  certifications: [],
                  educations: [],
                  positions: [],
                  profile: null,
                  projects: repositories
                    .filter(({ htmlUrl }) => selected.has(htmlUrl))
                    .map(repositoryToProject),
                })
            : undefined
        }
        open={open}
        selected={selected}
        title={m.profile_form_github_review_title()}
      >
        <VStack gap="x4">
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (!open || !username.trim()) return;
              const controller = new AbortController();
              replaceSearch(controller);
              try {
                const results = await fetchGitHubRepositories(username, controller.signal);
                if (controller.signal.aborted) return;
                const originals = results.filter((repository) => !repository.fork);
                setRepositories(originals);
                if (originals.length === 0) setError(m.profile_form_github_empty());
              } catch (caught) {
                if (controller.signal.aborted) return;
                const code =
                  caught instanceof GitHubRepositoryError ? caught.code : "request_failed";
                if (code === "invalid_username") setError(m.profile_form_github_invalid_username());
                else if (code === "not_found") setError(m.profile_form_github_not_found());
                else if (code === "rate_limited") setError(m.profile_form_github_rate_limited());
                else setError(m.profile_form_github_request_failed());
              } finally {
                if (!controller.signal.aborted) {
                  request.current = null;
                  setLoading(false);
                }
              }
            }}
          >
            <Field.Root controlId="github-username" invalid={Boolean(error)}>
              <Field.Label htmlFor="github-username">
                {m.profile_form_github_username()}
              </Field.Label>
              <Flex align="center" gap="x2">
                <TextField
                  autoComplete="off"
                  onChange={(event) => {
                    replaceSearch(null);
                    setUsername(event.target.value);
                  }}
                  placeholder={m.profile_form_github_username_placeholder()}
                  spellCheck={false}
                  stretch
                  value={username}
                />
                <Button
                  disabled={!username.trim() || loading}
                  loading={loading}
                  type="submit"
                  variant="outline"
                >
                  {m.profile_form_github_search()}
                </Button>
              </Flex>
              {error ? <Field.Error>{error}</Field.Error> : null}
            </Field.Root>
          </form>
          {repositories.length ? (
            <VStack gap="x2">
              {repositories.map((repository) => (
                <ImportSelectionItem
                  checked={selected.has(repository.htmlUrl)}
                  description={repository.description}
                  key={repository.htmlUrl}
                  label={repository.name}
                  onCheckedChange={(checked) =>
                    setSelected((current) => {
                      const next = new Set(current);
                      if (checked) next.add(repository.htmlUrl);
                      else next.delete(repository.htmlUrl);
                      return next;
                    })
                  }
                />
              ))}
            </VStack>
          ) : null}
          <Callout tone="neutral">{m.profile_form_github_public_only()}</Callout>
        </VStack>
      </ProfileImportDialog>
    </>
  );
}
