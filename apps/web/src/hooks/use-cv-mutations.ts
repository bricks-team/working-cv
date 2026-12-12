import {
  type CvCertification,
  type CvPaper,
  type CvAward,
  type CvEducation,
  type CvPosition,
  type CvProfile,
  type CvProject,
  type CvSectionLayout,
  type CvDocument,
  type CvAppearance,
} from "@working-cv/cv-document";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fetchQuery, useMutation, useRelayEnvironment } from "react-relay";
import { match } from "ts-pattern";
import DashboardQueryRequest, { type DashboardQuery } from "~/__generated__/DashboardQuery.graphql";
import PublishMutation from "~/__generated__/useCvMutationsPublishMutation.graphql";
import SaveMutation from "~/__generated__/useCvMutationsSaveMutation.graphql";
import UnpublishMutation from "~/__generated__/useCvMutationsUnpublishMutation.graphql";
import type { useCvMutationsPublishMutation } from "~/__generated__/useCvMutationsPublishMutation.graphql";
import type { useCvMutationsSaveMutation } from "~/__generated__/useCvMutationsSaveMutation.graphql";
import type { useCvMutationsUnpublishMutation } from "~/__generated__/useCvMutationsUnpublishMutation.graphql";
import {
  addCertificationToDocument,
  addPaperToDocument,
  addAwardToDocument,
  addEducationToDocument,
  addPositionToDocument,
  addProjectToDocument,
  deleteCertificationFromDocument,
  deletePaperFromDocument,
  deleteAwardFromDocument,
  deleteEducationFromDocument,
  deletePositionFromDocument,
  deleteProjectFromDocument,
  reorderCvDocument,
  updateAppearanceInDocument,
  updateCertificationInDocument,
  updatePaperInDocument,
  updateAwardInDocument,
  updateEducationInDocument,
  updatePositionInDocument,
  updateProfileInDocument,
  updateProjectInDocument,
} from "~/lib/cv-document-store";
import { m } from "~/paraglide/messages";
import { trackMutation } from "~/lib/telemetry";
import { isConflict } from "~/lib/relay/is-conflict";
import type { ProfileImportData } from "~/lib/profile-import";
import { mergeProfileImportIntoDocument } from "~/lib/merge-profile-import";
import { removeCvImage } from "~/lib/browser-api/client";

type ProfilePayload = CvProfile;
type CertificationPayload = Omit<CvCertification, "id">;
type AwardPayload = Omit<CvAward, "id">;
type PaperPayload = Omit<CvPaper, "id">;
type EducationPayload = Omit<CvEducation, "id">;
type PositionPayload = Omit<CvPosition, "id">;
type ProjectPayload = Omit<CvProject, "id">;

function normalizePosition(data: PositionPayload): PositionPayload {
  return {
    company: data.company,
    companyId: data.companyId,
    description: data.description ?? null,
    endDate: data.endDate ?? null,
    employmentType: data.employmentType,
    images: data.images ?? [],
    location: data.location ?? null,
    role: data.role,
    showInCv: data.showInCv,
    startDate: data.startDate,
  };
}

function normalizeEducation(data: EducationPayload): EducationPayload {
  return {
    degree: data.degree ?? null,
    description: data.description ?? null,
    endDate: data.endDate ?? null,
    fieldOfStudy: data.fieldOfStudy ?? null,
    doubleMajor: data.doubleMajor ?? null,
    institution: data.institution,
    institutionId: data.institutionId,
    location: data.location ?? null,
    showInCv: data.showInCv,
    startDate: data.startDate ?? null,
  };
}

function normalizeCertification(data: CertificationPayload): CertificationPayload {
  return {
    credentialId: data.credentialId ?? null,
    endDate: data.endDate ?? null,
    issuer: data.issuer,
    name: data.name,
    showInCv: data.showInCv,
    startDate: data.startDate ?? null,
    url: data.url ?? null,
  };
}

function normalizePaper(data: PaperPayload): PaperPayload {
  return {
    authors: data.authors ?? null,
    description: data.description ?? null,
    venue: data.venue,
    title: data.title,
    showInCv: data.showInCv,
    startDate: data.startDate ?? null,
    url: data.url ?? null,
  };
}

function normalizeProject(data: ProjectPayload): ProjectPayload {
  return {
    description: data.description ?? null,
    endDate: data.endDate ?? null,
    images: data.images ?? [],
    kind: data.kind ?? null,
    ...(data.section ? { section: data.section } : {}),
    showInCv: data.showInCv,
    startDate: data.startDate ?? null,
    tags: data.tags ?? [],
    title: data.title,
    url: data.url ?? null,
  };
}

interface CvMutationCallbacks {
  onAddCertificationSuccess?: () => void;
  onAddPaperSuccess?: () => void;
  onAddAwardSuccess?: () => void;
  onAddEducationSuccess?: () => void;
  onAddPositionSuccess?: () => void;
  onAddProjectSuccess?: () => void;
  onDeleteCertificationSuccess?: () => void;
  onDeletePaperSuccess?: () => void;
  onDeleteAwardSuccess?: () => void;
  onDeleteEducationSuccess?: () => void;
  onDeletePositionSuccess?: () => void;
  onDeleteProjectSuccess?: () => void;
  onImportProfileDataSuccess?: () => void;
  onImportProfileDataError?: (message: string) => void;
  onSaveProfileSuccess?: () => void;
  onSetExperienceTimelineVisibilityError?: () => void;
  onSetExperienceTimelineVisibilitySuccess?: (visible: boolean) => void;
  onSetAppearanceError?: () => void;
  onSetAppearanceSuccess?: () => void;
  onUpdateCertificationSuccess?: (id: string) => void;
  onUpdatePaperSuccess?: (id: string) => void;
  onUpdateAwardSuccess?: (id: string) => void;
  onUpdateEducationSuccess?: (id: string) => void;
  onUpdatePositionSuccess?: (id: string) => void;
  onUpdateProjectSuccess?: (id: string) => void;
  onPublishSuccess?: (publicUrlEnabled: boolean) => void;
  onPublicationError?: (message: string) => void;
  onUnpublishSuccess?: () => void;
}

interface UseCvMutationsOptions {
  resumeId?: string;
  callbacks?: CvMutationCallbacks;
  onRequestDelete: (request: CvDeleteRequest) => void;
  document: CvDocument;
  documentRevision: number;
  documentConflict: boolean;
  onSavingChange: (saving: boolean) => void;
  publishedRevision?: number;
  published: boolean;
  shareToken: string | null;
  publicUrlEnabled: boolean;
  setDocument: (document: CvDocument, revision: number) => void;
}

export interface CvSaveResult {
  readonly draftSaved: boolean;
  readonly publicationSynced: boolean;
  readonly error?: string;
}

export interface CvDeleteRequest {
  readonly id: string;
  readonly type: "award" | "paper" | "certification" | "education" | "position" | "project";
  readonly confirm: () => Promise<CvSaveResult>;
}

export interface CvPublicationState {
  readonly shareToken: string | null;
  readonly publicUrlEnabled: boolean;
}

interface PublicationAttempt {
  readonly expectedRevision: number;
  readonly expectedPublication: CvPublicationState | null;
  readonly publicUrlEnabled: boolean;
}

function samePublication(expected: CvPublicationState | null, current: CvPublicationState | null) {
  return (
    expected?.shareToken === current?.shareToken &&
    expected?.publicUrlEnabled === current?.publicUrlEnabled
  );
}

export function useCvMutations({
  resumeId,
  callbacks = {},
  onRequestDelete,
  document,
  documentRevision,
  documentConflict,
  onSavingChange,
  publishedRevision = documentRevision,
  published,
  shareToken,
  publicUrlEnabled,
  setDocument,
}: UseCvMutationsOptions) {
  const {
    onPublicationError,
    onImportProfileDataError,
    onImportProfileDataSuccess,
    onSetExperienceTimelineVisibilityError,
    onSetExperienceTimelineVisibilitySuccess,
  } = callbacks;
  const environment = useRelayEnvironment();
  const [commitSave] = useMutation<useCvMutationsSaveMutation>(SaveMutation);
  const [commitPublish, publishing] = useMutation<useCvMutationsPublishMutation>(PublishMutation);
  const [commitUnpublish] = useMutation<useCvMutationsUnpublishMutation>(UnpublishMutation);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [publicationError, setPublicationError] = useState<string | null>(
    published && publishedRevision < documentRevision ? m.dashboard_publication_pending() : null,
  );
  const savedDocument = useRef({ document, revision: documentRevision });
  const savingRef = useRef(false);
  const publicationBusyRef = useRef(false);
  const publicationNeedsReview = useRef(published && publishedRevision < documentRevision);
  const publication = useMemo<CvPublicationState | null>(
    () => (published ? { shareToken, publicUrlEnabled } : null),
    [published, shareToken, publicUrlEnabled],
  );
  const currentReview = useRef({ documentConflict, publication });
  useLayoutEffect(() => {
    currentReview.current = { documentConflict, publication };
  }, [documentConflict, publication]);
  const [pendingPublication, setPendingPublication] = useState<PublicationAttempt | null>(null);
  const retryPublicUrlEnabled =
    pendingPublication && samePublication(pendingPublication.expectedPublication, publication)
      ? pendingPublication.publicUrlEnabled
      : publication?.publicUrlEnabled;

  const publishDocument = useCallback(
    (attempt: PublicationAttempt) =>
      new Promise<boolean>((resolve) => {
        if (
          publicationBusyRef.current ||
          attempt.expectedRevision !== savedDocument.current.revision
        ) {
          resolve(false);
          return;
        }
        publicationBusyRef.current = true;
        const fail = async (conflict = false) => {
          setPendingPublication(conflict ? null : attempt);
          let message = m.dashboard_publication_pending();
          if (conflict) {
            publicationNeedsReview.current = true;
            const refreshed = await fetchQuery<DashboardQuery>(
              environment,
              DashboardQueryRequest,
              { resumeId },
              { fetchPolicy: "network-only" },
            )
              .toPromise()
              .catch(() => undefined);
            if (
              !refreshed?.viewer?.publicSnapshot ||
              refreshed.viewer.publicationResumeId !== (resumeId ?? null) ||
              refreshed.viewer.document?.revision !== attempt.expectedRevision
            )
              message = m.dashboard_save_conflict();
          }
          publicationBusyRef.current = false;
          setPublicationError(message);
          onPublicationError?.(conflict ? message : m.dashboard_errors_publish_failed());
          resolve(false);
        };
        commitPublish({
          variables: { input: { resumeId, ...attempt } },
          onCompleted: ({ publishCv }, errors) => {
            if (
              errors?.length ||
              !publishCv?.publicSnapshot ||
              (!publishCv.publicSnapshot.publicUrlEnabled && !publishCv.shareToken)
            ) {
              void fail(errors?.some(isConflict));
              return;
            }
            publicationBusyRef.current = false;
            publicationNeedsReview.current = false;
            setPendingPublication(null);
            setPublicationError(null);
            resolve(true);
          },
          onError: (error) => void fail(isConflict(error)),
        });
      }),
    [commitPublish, environment, onPublicationError, resumeId],
  );

  const persist = useCallback(
    async (
      nextDocument: CvDocument,
      onSuccess?: () => void | Promise<void>,
      eventName?: string,
      onError?: () => void,
    ): Promise<CvSaveResult> => {
      if (
        currentReview.current.documentConflict ||
        savingRef.current ||
        publicationBusyRef.current ||
        document !== savedDocument.current.document
      ) {
        const error = currentReview.current.documentConflict
          ? m.dashboard_save_conflict()
          : m.dashboard_save_in_progress();
        setFetchError(error);
        return { draftSaved: false, publicationSynced: false, error };
      }
      savingRef.current = true;
      onSavingChange(true);
      setFetchError(null);
      try {
        const result = await new Promise<{ revision: number } | { conflict: boolean }>(
          (resolve, reject) => {
            commitSave({
              variables: {
                resumeId,
                input: {
                  expectedRevision: savedDocument.current.revision,
                  payload: JSON.stringify(nextDocument),
                  version: 1,
                },
              },
              onCompleted: (response, errors) => {
                const revision = response.saveDocument?.document?.revision;
                if (errors?.length || revision == null) {
                  resolve({ conflict: errors?.some(isConflict) ?? false });
                } else {
                  resolve({ revision });
                }
              },
              onError: reject,
            });
          },
        ).catch((error: unknown) => ({ conflict: isConflict(error) }));
        if ("conflict" in result) {
          const error = result.conflict
            ? m.dashboard_save_conflict()
            : m.dashboard_errors_save_failed();
          if (onError) onError();
          else setFetchError(error);
          return { draftSaved: false, publicationSynced: false, error };
        }
        const { revision } = result;
        savedDocument.current = { document: nextDocument, revision };
        setDocument(nextDocument, revision);
        const publicationSynced =
          publication && !publicationNeedsReview.current
            ? await publishDocument({
                expectedRevision: revision,
                expectedPublication: publication,
                publicUrlEnabled: publication.publicUrlEnabled,
              })
            : !published;
        setFetchError(null);
        if (eventName) trackMutation(eventName);
        await onSuccess?.();
        return { draftSaved: true, publicationSynced };
      } finally {
        savingRef.current = false;
        onSavingChange(false);
      }
    },
    [
      commitSave,
      document,
      onSavingChange,
      publication,
      publishDocument,
      published,
      resumeId,
      setDocument,
    ],
  );

  const saveProfile = useCallback(
    (data: ProfilePayload) =>
      persist(
        updateProfileInDocument(document, {
          ...(data.contactLocation || document.profile?.contactLocation !== undefined
            ? { contactLocation: data.contactLocation ?? null }
            : {}),
          ...(data.email || document.profile?.email !== undefined
            ? { email: data.email ?? null }
            : {}),
          bio: data.bio ?? null,
          displayName: data.displayName ?? null,
          headline: data.headline ?? null,
          links: data.links ?? [],
          phone: data.phone ?? null,
          website: data.website ?? null,
        }),
        callbacks.onSaveProfileSuccess,
        "dashboard.profile.save",
      ),
    [callbacks.onSaveProfileSuccess, document, persist],
  );

  const setExperienceTimelineVisibility = useCallback(
    (showExperienceTimeline: boolean) =>
      persist(
        updateProfileInDocument(document, { showExperienceTimeline }),
        () => onSetExperienceTimelineVisibilitySuccess?.(showExperienceTimeline),
        "dashboard.experience_timeline.visibility",
        onSetExperienceTimelineVisibilityError,
      ),
    [
      document,
      onSetExperienceTimelineVisibilityError,
      onSetExperienceTimelineVisibilitySuccess,
      persist,
    ],
  );

  const setAppearance = useCallback(
    (appearance: CvAppearance) =>
      persist(
        updateAppearanceInDocument(document, appearance),
        callbacks.onSetAppearanceSuccess,
        "dashboard.appearance.update",
        callbacks.onSetAppearanceError,
      ),
    [callbacks.onSetAppearanceError, callbacks.onSetAppearanceSuccess, document, persist],
  );

  const addPosition = useCallback(
    (data: PositionPayload) =>
      persist(
        addPositionToDocument(document, { ...normalizePosition(data), id: crypto.randomUUID() }),
        callbacks.onAddPositionSuccess,
        "dashboard.experience.add",
      ),
    [callbacks.onAddPositionSuccess, document, persist],
  );

  const addEducation = useCallback(
    (data: EducationPayload) =>
      persist(
        addEducationToDocument(document, { ...normalizeEducation(data), id: crypto.randomUUID() }),
        callbacks.onAddEducationSuccess,
        "dashboard.education.add",
      ),
    [callbacks.onAddEducationSuccess, document, persist],
  );

  const updateEducation = useCallback(
    ({ id, data }: { id: string; data: EducationPayload }) =>
      persist(
        updateEducationInDocument(document, id, normalizeEducation(data)),
        () => callbacks.onUpdateEducationSuccess?.(id),
        "dashboard.education.update",
      ),
    [callbacks, document, persist],
  );

  const addCertification = useCallback(
    (data: CertificationPayload) =>
      persist(
        addCertificationToDocument(document, {
          ...normalizeCertification(data),
          id: crypto.randomUUID(),
        }),
        callbacks.onAddCertificationSuccess,
        "dashboard.certification.add",
      ),
    [callbacks.onAddCertificationSuccess, document, persist],
  );

  const updateCertification = useCallback(
    ({ id, data }: { id: string; data: CertificationPayload }) =>
      persist(
        updateCertificationInDocument(document, id, normalizeCertification(data)),
        () => callbacks.onUpdateCertificationSuccess?.(id),
        "dashboard.certification.update",
      ),
    [callbacks, document, persist],
  );

  const addPaper = useCallback(
    (data: PaperPayload) =>
      persist(
        addPaperToDocument(document, { ...normalizePaper(data), id: crypto.randomUUID() }),
        callbacks.onAddPaperSuccess,
        "dashboard.paper.add",
      ),
    [callbacks.onAddPaperSuccess, document, persist],
  );

  const updatePaper = useCallback(
    ({ id, data }: { id: string; data: PaperPayload }) =>
      persist(
        updatePaperInDocument(document, id, normalizePaper(data)),
        () => callbacks.onUpdatePaperSuccess?.(id),
        "dashboard.paper.update",
      ),
    [callbacks, document, persist],
  );

  const addAward = useCallback(
    (data: AwardPayload) =>
      persist(
        addAwardToDocument(document, { ...data, id: crypto.randomUUID() }),
        callbacks.onAddAwardSuccess,
        "dashboard.award.add",
      ),
    [callbacks.onAddAwardSuccess, document, persist],
  );

  const updateAward = useCallback(
    ({ id, data }: { id: string; data: AwardPayload }) =>
      persist(
        updateAwardInDocument(document, id, data),
        () => callbacks.onUpdateAwardSuccess?.(id),
        "dashboard.award.update",
      ),
    [callbacks, document, persist],
  );

  const updatePosition = useCallback(
    ({ id, data }: { id: string; data: PositionPayload }) =>
      persist(
        updatePositionInDocument(document, id, normalizePosition(data)),
        () => callbacks.onUpdatePositionSuccess?.(id),
        "dashboard.experience.update",
      ),
    [callbacks, document, persist],
  );

  const addProject = useCallback(
    (data: ProjectPayload) =>
      persist(
        addProjectToDocument(document, { ...normalizeProject(data), id: crypto.randomUUID() }),
        callbacks.onAddProjectSuccess,
        "dashboard.project.add",
      ),
    [callbacks.onAddProjectSuccess, document, persist],
  );

  const updateProject = useCallback(
    ({ id, data }: { id: string; data: ProjectPayload }) =>
      persist(
        updateProjectInDocument(document, id, normalizeProject(data)),
        () => callbacks.onUpdateProjectSuccess?.(id),
        "dashboard.project.update",
      ),
    [callbacks, document, persist],
  );

  const reorder = useCallback(
    (
      section: "awards" | "papers" | "certifications" | "educations" | "positions" | "projects",
      order: string[],
    ) =>
      persist(
        reorderCvDocument(document, section, order),
        undefined,
        `dashboard.${section}.reorder`,
      ),
    [document, persist],
  );

  const importProfileData = useCallback(
    (data: ProfileImportData) => {
      const merged = mergeProfileImportIntoDocument(document, data);
      if (!merged) {
        const error = m.dashboard_errors_import_validation();
        onImportProfileDataError?.(error);
        return Promise.resolve({ draftSaved: false, publicationSynced: false, error });
      }
      return persist(merged, onImportProfileDataSuccess, "dashboard.profile_data.import");
    },
    [onImportProfileDataError, onImportProfileDataSuccess, document, persist],
  );

  const publish = useCallback(
    async (nextPublicUrlEnabled: boolean, expectedPublication: CvPublicationState | null) => {
      if (
        savingRef.current ||
        publicationBusyRef.current ||
        document !== savedDocument.current.document ||
        currentReview.current.documentConflict ||
        !samePublication(expectedPublication, currentReview.current.publication)
      )
        return false;
      const initialRevision = savedDocument.current.revision;
      if (initialRevision === 0) {
        const saved = await persist(savedDocument.current.document);
        if (
          !saved.draftSaved ||
          !saved.publicationSynced ||
          savingRef.current ||
          savedDocument.current.revision !== initialRevision + 1
        )
          return false;
      }
      const succeeded = await publishDocument({
        expectedRevision: savedDocument.current.revision,
        expectedPublication,
        publicUrlEnabled: nextPublicUrlEnabled,
      });
      if (succeeded) {
        trackMutation("dashboard.publication.publish");
        callbacks.onPublishSuccess?.(nextPublicUrlEnabled);
      }
      return succeeded;
    },
    [callbacks, document, persist, publishDocument],
  );

  const retryPublication = useCallback(
    (expectedPublication: CvPublicationState | null) =>
      retryPublicUrlEnabled === undefined
        ? Promise.resolve(false)
        : publish(retryPublicUrlEnabled, expectedPublication),
    [publish, retryPublicUrlEnabled],
  );

  const unpublish = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        if (savingRef.current || publicationBusyRef.current) {
          resolve(false);
          return;
        }
        publicationBusyRef.current = true;
        commitUnpublish({
          variables: {},
          onCompleted: (_, errors) => {
            publicationBusyRef.current = false;
            if (errors?.length) {
              callbacks.onPublicationError?.(m.dashboard_errors_unpublish_failed());
              resolve(false);
            } else {
              setFetchError(null);
              setPublicationError(null);
              setPendingPublication(null);
              publicationNeedsReview.current = false;
              trackMutation("dashboard.publication.unpublish");
              callbacks.onUnpublishSuccess?.();
              resolve(true);
            }
          },
          onError: () => {
            publicationBusyRef.current = false;
            callbacks.onPublicationError?.(m.dashboard_errors_unpublish_failed());
            resolve(false);
          },
        });
      }),
    [callbacks, commitUnpublish],
  );

  function requestDelete(
    type: CvDeleteRequest["type"],
    id: string,
    remove: (source: CvDocument, itemId: string) => CvDocument,
    onSuccess?: () => void,
  ) {
    onRequestDelete({
      type,
      id,
      confirm: () => {
        const images = match(type)
          .with("position", () => document.positions.find((item) => item.id === id)?.images ?? [])
          .with("project", () => document.projects.find((item) => item.id === id)?.images ?? [])
          .otherwise(() => []);
        return persist(
          remove(document, id),
          async () => {
            onSuccess?.();
            await Promise.allSettled(images.map((image) => removeCvImage(image.id)));
          },
          `dashboard.${type === "position" ? "experience" : type}.delete`,
        );
      },
    });
  }

  return {
    addCertification,
    addPaper,
    addAward,
    addEducation,
    addPosition,
    addProject,
    fetchError: documentConflict ? m.dashboard_save_conflict() : fetchError,
    importProfileData,
    publicationError,
    publishing,
    publish,
    reorder,
    retryPublication,
    retryPublicUrlEnabled,
    requestDeleteCertification: (id: string) =>
      requestDelete(
        "certification",
        id,
        deleteCertificationFromDocument,
        callbacks.onDeleteCertificationSuccess,
      ),
    requestDeletePaper: (id: string) =>
      requestDelete("paper", id, deletePaperFromDocument, callbacks.onDeletePaperSuccess),
    requestDeleteAward: (id: string) =>
      requestDelete("award", id, deleteAwardFromDocument, callbacks.onDeleteAwardSuccess),
    requestDeleteEducation: (id: string) =>
      requestDelete(
        "education",
        id,
        deleteEducationFromDocument,
        callbacks.onDeleteEducationSuccess,
      ),
    requestDeletePosition: (id: string) =>
      requestDelete("position", id, deletePositionFromDocument, callbacks.onDeletePositionSuccess),
    requestDeleteProject: (id: string) =>
      requestDelete("project", id, deleteProjectFromDocument, callbacks.onDeleteProjectSuccess),
    saveProfile,
    setAppearance,
    setSectionLayout: (sectionLayout: CvSectionLayout) =>
      persist({ ...document, sectionLayout }, undefined, "dashboard.section_layout.update"),
    setExperienceTimelineVisibility,
    unpublish,
    updateCertification,
    updatePaper,
    updateAward,
    updateEducation,
    updatePosition,
    updateProject,
  };
}
