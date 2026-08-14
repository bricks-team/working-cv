import {
  Box,
  Button,
  Callout,
  Dialog,
  Field,
  Flex,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { FolderIcon } from "@working-cv/icon";
import { useCallback, useState } from "react";
import {
  fetchGitHubRepositories,
  GitHubRepositoryError,
  repositoryToProject,
  type GitHubRepository,
} from "~/lib/github-repositories";
import type { ProfileImportData } from "~/lib/profile-import";
import { m } from "~/paraglide/messages";
import { ImportSelectionItem } from "./import-selection-item";

interface GitHubProjectImportProps {
  readonly onImport?: (data: ProfileImportData) => Promise<boolean | void>;
}

export function GitHubProjectImport({ onImport }: GitHubProjectImportProps) {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = (await fetchGitHubRepositories(username)).filter(
        (repository) => !repository.fork,
      );
      setRepositories(results);
      setSelected(new Set());
      if (results.length === 0) setError(m.profile_form_github_empty());
    } catch (caught) {
      const code = caught instanceof GitHubRepositoryError ? caught.code : "request_failed";
      setError(
        code === "invalid_username"
          ? m.profile_form_github_invalid_username()
          : code === "not_found"
            ? m.profile_form_github_not_found()
            : code === "rate_limited"
              ? m.profile_form_github_rate_limited()
              : m.profile_form_github_request_failed(),
      );
      setRepositories([]);
      setSelected(new Set());
    } finally {
      setLoading(false);
    }
  }, [username]);

  const importSelection = useCallback(async () => {
    if (!onImport) return;
    setImporting(true);
    try {
      const result = await onImport({
        certifications: [],
        educations: [],
        positions: [],
        profile: null,
        projects: repositories
          .filter(({ htmlUrl }) => selected.has(htmlUrl))
          .map(repositoryToProject),
      });
      if (result !== false) setOpen(false);
    } finally {
      setImporting(false);
    }
  }, [onImport, repositories, selected]);

  return (
    <>
      <Flex align="center" gap="x3" justify="between" wrap="wrap">
        <Flex align="center" className="min-w-0 flex-1" gap="x3">
          <span className="flex size-dimension-10 shrink-0 items-center justify-center rounded-container border border-stroke-neutral bg-background-layer">
            <FolderIcon aria-hidden="true" size={20} />
          </span>
          <Box className="min-w-0">
            <p className="text-label font-medium">{m.profile_form_github_title()}</p>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {m.profile_form_github_description()}
            </p>
          </Box>
        </Flex>
        <Button disabled={!onImport} onClick={() => setOpen(true)} type="button" variant="outline">
          {m.profile_form_github_action()}
        </Button>
      </Flex>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Content size="large">
          <Dialog.Header>
            <Dialog.Title>{m.profile_form_github_review_title()}</Dialog.Title>
            <Dialog.Description>{m.profile_form_github_review_description()}</Dialog.Description>
            <Dialog.Close aria-label={m.profile_form_github_review_close()} />
          </Dialog.Header>
          <Dialog.Body>
            <VStack gap="x4">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void search();
                }}
              >
                <Field.Root controlId="github-username" invalid={Boolean(error)}>
                  <Field.Label>{m.profile_form_github_username()}</Field.Label>
                  <Flex align="center" gap="x2">
                    <TextField
                      autoComplete="off"
                      onChange={(event) => setUsername(event.target.value)}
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
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close render={<Button type="button" variant="ghost" />}>
              {m.profile_form_cancel()}
            </Dialog.Close>
            <Button
              disabled={selected.size === 0 || importing}
              loading={importing}
              onClick={() => void importSelection()}
              type="button"
            >
              {m.profile_form_import_confirm()}
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
