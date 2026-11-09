import {
  type CvCertification,
  type CvPaper,
  type CvEducation,
  type CvPosition,
  type CvProfile,
  type CvProject,
  parseCvDocument,
  type CvDocument,
  type CvAppearance,
} from "@working-cv/cv-document";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useMutation } from "react-relay";
import { match } from "ts-pattern";
import PublishMutation from "~/__generated__/useCvMutationsPublishMutation.graphql";
import SyncMutation from "~/__generated__/useCvMutationsSyncMutation.graphql";
import SaveMutation from "~/__generated__/useCvMutationsSaveMutation.graphql";
import UnpublishMutation from "~/__generated__/useCvMutationsUnpublishMutation.graphql";
import type { useCvMutationsPublishMutation } from "~/__generated__/useCvMutationsPublishMutation.graphql";
import type { useCvMutationsSyncMutation } from "~/__generated__/useCvMutationsSyncMutation.graphql";
import type { useCvMutationsSaveMutation } from "~/__generated__/useCvMutationsSaveMutation.graphql";
import type { useCvMutationsUnpublishMutation } from "~/__generated__/useCvMutationsUnpublishMutation.graphql";
import {
  addCertificationToDocument,
  addPaperToDocument,
  addEducationToDocument,
  addPositionToDocument,
  addProjectToDocument,
  deleteCertificationFromDocument,
  deletePaperFromDocument,
  deleteEducationFromDocument,
  deletePositionFromDocument,
  deleteProjectFromDocument,
  reorderCvDocument,
  updateAppearanceInDocument,
  updateCertificationInDocument,
  updatePaperInDocument,
  updateEducationInDocument,
  updatePositionInDocument,
  updateProfileInDocument,
  updateProjectInDocument,
} from "~/lib/cv-document-store";
import { m } from "~/paraglide/messages";
import { trackMutation } from "~/lib/telemetry";
import { mergeProfileImportIntoDocument, type ProfileImportData } from "~/lib/profile-import";
import { removeCvImage } from "~/lib/browser-api/client";

type ProfilePayload = CvProfile;
type CertificationPayload = Omit<CvCertification, "id">;
type PaperPayload = Omit<CvPaper, "id">;
type EducationPayload = Omit<CvEducation, "id">;
type PositionPayload = Omit<CvPosition, "id">;
type ProjectPayload = Omit<CvProject, "id">;

interface CvMutationCallbacks {
  onAddCertificationSuccess?: () => void;
  onAddPaperSuccess?: () => void;
  onAddEducationSuccess?: () => void;
  onAddPositionSuccess?: () => void;
  onAddProjectSuccess?: () => void;
  onDeleteCertificationSuccess?: () => void;
  onDeletePaperSuccess?: () => void;
  onDeleteEducationSuccess?: () => void;
  onDeletePositionSuccess?: () => void;
  onDeleteProjectSuccess?: () => void;
  onImportProfileDataSuccess?: () => void;
  onSaveProfileSuccess?: () => void;
  onSetExperienceTimelineVisibilityError?: () => void;
  onSetExperienceTimelineVisibilitySuccess?: (visible: boolean) => void;
  onSetAppearanceError?: () => void;
  onSetAppearanceSuccess?: () => void;
  onUpdateCertificationSuccess?: (id: string) => void;
  onUpdatePaperSuccess?: (id: string) => void;
  onUpdateEducationSuccess?: (id: string) => void;
  onUpdatePositionSuccess?: (id: string) => void;
  onUpdateProjectSuccess?: (id: string) => void;
  onPublishSuccess?: (publicUrlEnabled: boolean) => void;
  onPublicationError?: (message: string) => void;
  onUnpublishSuccess?: () => void;
}

interface UseCvMutationsOptions {
  callbacks?: CvMutationCallbacks;
  document: CvDocument;
  documentRevision?: number;
  publishedRevision?: number;
  published: boolean;
  shareToken: string | null;
  publicUrlEnabled: boolean;
  setDocument: Dispatch<SetStateAction<CvDocument>>;
}

export interface CvSaveResult {
  readonly draftSaved: boolean;
  readonly publicationSynced: boolean;
  readonly error?: string;
}

export interface CvPublicationState {
  readonly shareToken: string;
  readonly publicUrlEnabled: boolean;
}

interface PublicationAttempt {
  readonly documentEpoch: number;
  readonly expectedRevision: number;
  readonly expectedPublication: CvPublicationState | null;
  readonly publicUrlEnabled?: boolean;
  readonly onSuccess?: () => void;
}

function isConflict(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("extensions" in error)) return false;
  const extensions = error.extensions;
  return (
    typeof extensions === "object" &&
    extensions !== null &&
    "code" in extensions &&
    extensions.code === "CONFLICT"
  );
}

export function useCvMutations({
  callbacks = {},
  document,
  documentRevision = 0,
  publishedRevision = documentRevision,
  published,
  shareToken,
  publicUrlEnabled,
  setDocument,
}: UseCvMutationsOptions) {
  const {
    onPublicationError,
    onSetExperienceTimelineVisibilityError,
    onSetExperienceTimelineVisibilitySuccess,
  } = callbacks;
  const [commitSave] = useMutation<useCvMutationsSaveMutation>(SaveMutation);
  const [commitPublish] = useMutation<useCvMutationsPublishMutation>(PublishMutation);
  const [commitSync] = useMutation<useCvMutationsSyncMutation>(SyncMutation);
  const [commitUnpublish] = useMutation<useCvMutationsUnpublishMutation>(UnpublishMutation);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [publicationError, setPublicationError] = useState<string | null>(
    published && publishedRevision < documentRevision ? m.dashboard_publication_pending() : null,
  );
  const [publishing, setPublishing] = useState(false);
  const revisionRef = useRef(documentRevision);
  const documentEpochRef = useRef(0);
  const [currentRevision, setCurrentRevision] = useState(documentRevision);
  const documentRef = useRef(document);
  const savingRef = useRef(false);
  const publicationBusyRef = useRef(false);
  const publicationNeedsReview = useRef(published && publishedRevision < documentRevision);
  const publicationRef = useRef<CvPublicationState | null>(
    shareToken ? { shareToken, publicUrlEnabled } : null,
  );
  const pendingPublicationRef = useRef<PublicationAttempt | null>(null);
  useEffect(() => {
    publicationRef.current = shareToken ? { shareToken, publicUrlEnabled } : null;
  }, [shareToken, publicUrlEnabled]);
  documentRef.current = document;
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    type: "paper" | "certification" | "education" | "position" | "project";
  } | null>(null);

  const publishDocument = useCallback(
    (
      attempt: PublicationAttempt = {
        documentEpoch: documentEpochRef.current,
        expectedRevision: revisionRef.current,
        expectedPublication: publicationRef.current,
      },
    ) =>
      new Promise<boolean>((resolve) => {
        const isCurrent = () =>
          attempt.documentEpoch === documentEpochRef.current &&
          attempt.expectedRevision === revisionRef.current;
        if (publicationBusyRef.current || !isCurrent()) {
          resolve(false);
          return;
        }
        publicationBusyRef.current = true;
        setPublishing(true);
        pendingPublicationRef.current = attempt;
        const finish = (succeeded: boolean, conflict = false) => {
          publicationBusyRef.current = false;
          setPublishing(false);
          if (!isCurrent()) {
            resolve(false);
            return;
          }
          setPublicationError(
            succeeded
              ? null
              : conflict
                ? m.dashboard_save_conflict()
                : m.dashboard_publication_pending(),
          );
          if (succeeded) {
            publicationNeedsReview.current = false;
            pendingPublicationRef.current = null;
          }
          resolve(succeeded);
        };
        const fail = (conflict = false) => {
          if (isCurrent()) {
            onPublicationError?.(
              conflict ? m.dashboard_save_conflict() : m.dashboard_errors_publish_failed(),
            );
          }
          finish(false, conflict);
        };
        const completed = (
          cv:
            | {
                readonly shareToken: string | null | undefined;
                readonly publicSnapshot: { readonly publicUrlEnabled: boolean } | null | undefined;
              }
            | null
            | undefined,
          errors: readonly unknown[] | null | undefined,
        ) => {
          if (!isCurrent()) {
            finish(false);
            return;
          }
          if (errors?.length || !cv?.shareToken || !cv.publicSnapshot) {
            fail(errors?.some(isConflict));
            return;
          }
          publicationRef.current = {
            shareToken: cv.shareToken,
            publicUrlEnabled: cv.publicSnapshot.publicUrlEnabled,
          };
          attempt.onSuccess?.();
          finish(true);
        };
        if (attempt.publicUrlEnabled === undefined) {
          if (!attempt.expectedPublication) {
            fail(true);
            return;
          }
          commitSync({
            variables: {
              input: {
                expectedRevision: attempt.expectedRevision,
                expectedShareToken: attempt.expectedPublication.shareToken,
              },
            },
            onCompleted: (response, errors) => completed(response.syncPublishedCv, errors),
            onError: () => fail(),
          });
        } else {
          commitPublish({
            variables: {
              input: {
                expectedRevision: attempt.expectedRevision,
                expectedPublication: attempt.expectedPublication,
                publicUrlEnabled: attempt.publicUrlEnabled,
              },
            },
            onCompleted: (response, errors) => completed(response.publishCv, errors),
            onError: () => fail(),
          });
        }
      }),
    [commitPublish, commitSync, onPublicationError],
  );

  const persist = useCallback(
    (nextDocument: CvDocument, onSuccess?: () => void, eventName?: string, onError?: () => void) =>
      new Promise<CvSaveResult>((resolve) => {
        if (savingRef.current || publicationBusyRef.current || document !== documentRef.current) {
          const error = m.dashboard_save_in_progress();
          setFetchError(error);
          resolve({ draftSaved: false, publicationSynced: false, error });
          return;
        }
        const documentEpoch = documentEpochRef.current;
        const expectedRevision = revisionRef.current;
        const isCurrent = (revision = expectedRevision) =>
          documentEpoch === documentEpochRef.current && revision === revisionRef.current;
        savingRef.current = true;
        setFetchError(null);
        const fail = (conflict = false) => {
          savingRef.current = false;
          const error = conflict ? m.dashboard_save_conflict() : m.dashboard_errors_save_failed();
          if (isCurrent()) {
            if (onError) onError();
            else setFetchError(error);
          }
          resolve({ draftSaved: false, publicationSynced: false, error });
        };
        commitSave({
          variables: {
            input: {
              expectedRevision,
              payload: JSON.stringify(nextDocument),
              version: 1,
            },
          },
          onCompleted: (response, errors) => {
            const revision = response.saveDocument?.document?.revision;
            if (errors?.length || revision == null) {
              fail(errors?.some(isConflict));
            } else if (!isCurrent()) {
              savingRef.current = false;
              resolve({ draftSaved: true, publicationSynced: false });
            } else {
              revisionRef.current = revision;
              setCurrentRevision(revision);
              documentRef.current = nextDocument;
              setDocument(nextDocument);
              void (
                published && !publicationNeedsReview.current
                  ? publishDocument()
                  : Promise.resolve(!published)
              ).then((snapshotSaved) => {
                savingRef.current = false;
                if (isCurrent(revision)) {
                  setFetchError(null);
                  if (eventName) trackMutation(eventName);
                  onSuccess?.();
                }
                resolve({
                  draftSaved: true,
                  publicationSynced: snapshotSaved && isCurrent(revision),
                });
              });
            }
          },
          onError: () => fail(),
        });
      }),
    [commitSave, document, publishDocument, published, setDocument],
  );

  const saveProfile = useCallback(
    (data: ProfilePayload) =>
      persist(
        updateProfileInDocument(document, {
          address: data.address ?? null,
          bio: data.bio ?? null,
          displayName: data.displayName ?? null,
          headline: data.headline ?? null,
          links: data.links ?? [],
          location: data.location ?? null,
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
        addPositionToDocument(document, {
          company: data.company,
          companyId: data.companyId,
          description: data.description ?? null,
          endDate: data.endDate ?? null,
          employmentType: data.employmentType,
          id: crypto.randomUUID(),
          images: data.images ?? [],
          location: data.location ?? null,
          role: data.role,
          showInCv: data.showInCv,
          startDate: data.startDate,
        }),
        callbacks.onAddPositionSuccess,
        "dashboard.experience.add",
      ),
    [callbacks.onAddPositionSuccess, document, persist],
  );

  const addEducation = useCallback(
    (data: EducationPayload) =>
      persist(
        addEducationToDocument(document, {
          degree: data.degree ?? null,
          description: data.description ?? null,
          endDate: data.endDate ?? null,
          fieldOfStudy: data.fieldOfStudy ?? null,
          doubleMajor: data.doubleMajor ?? null,
          id: crypto.randomUUID(),
          institution: data.institution,
          institutionId: data.institutionId,
          location: data.location ?? null,
          showInCv: data.showInCv,
          startDate: data.startDate ?? null,
        }),
        callbacks.onAddEducationSuccess,
        "dashboard.education.add",
      ),
    [callbacks.onAddEducationSuccess, document, persist],
  );

  const updateEducation = useCallback(
    ({ id, data }: { id: string; data: EducationPayload }) =>
      persist(
        updateEducationInDocument(document, id, {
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
        }),
        () => callbacks.onUpdateEducationSuccess?.(id),
        "dashboard.education.update",
      ),
    [callbacks, document, persist],
  );

  const addCertification = useCallback(
    (data: CertificationPayload) =>
      persist(
        addCertificationToDocument(document, {
          credentialId: data.credentialId ?? null,
          endDate: data.endDate ?? null,
          id: crypto.randomUUID(),
          issuer: data.issuer,
          name: data.name,
          showInCv: data.showInCv,
          startDate: data.startDate ?? null,
          url: data.url ?? null,
        }),
        callbacks.onAddCertificationSuccess,
        "dashboard.certification.add",
      ),
    [callbacks.onAddCertificationSuccess, document, persist],
  );

  const updateCertification = useCallback(
    ({ id, data }: { id: string; data: CertificationPayload }) =>
      persist(
        updateCertificationInDocument(document, id, {
          credentialId: data.credentialId ?? null,
          endDate: data.endDate ?? null,
          issuer: data.issuer,
          name: data.name,
          showInCv: data.showInCv,
          startDate: data.startDate ?? null,
          url: data.url ?? null,
        }),
        () => callbacks.onUpdateCertificationSuccess?.(id),
        "dashboard.certification.update",
      ),
    [callbacks, document, persist],
  );

  const addPaper = useCallback(
    (data: PaperPayload) =>
      persist(
        addPaperToDocument(document, {
          authors: data.authors ?? null,
          description: data.description ?? null,
          id: crypto.randomUUID(),
          venue: data.venue,
          title: data.title,
          showInCv: data.showInCv,
          startDate: data.startDate ?? null,
          url: data.url ?? null,
        }),
        callbacks.onAddPaperSuccess,
        "dashboard.paper.add",
      ),
    [callbacks.onAddPaperSuccess, document, persist],
  );

  const updatePaper = useCallback(
    ({ id, data }: { id: string; data: PaperPayload }) =>
      persist(
        updatePaperInDocument(document, id, {
          authors: data.authors ?? null,
          description: data.description ?? null,
          venue: data.venue,
          title: data.title,
          showInCv: data.showInCv,
          startDate: data.startDate ?? null,
          url: data.url ?? null,
        }),
        () => callbacks.onUpdatePaperSuccess?.(id),
        "dashboard.paper.update",
      ),
    [callbacks, document, persist],
  );

  const updatePosition = useCallback(
    ({ id, data }: { id: string; data: PositionPayload }) =>
      persist(
        updatePositionInDocument(document, id, {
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
        }),
        () => callbacks.onUpdatePositionSuccess?.(id),
        "dashboard.experience.update",
      ),
    [callbacks, document, persist],
  );

  const addProject = useCallback(
    (data: ProjectPayload) =>
      persist(
        addProjectToDocument(document, {
          description: data.description ?? null,
          endDate: data.endDate ?? null,
          id: crypto.randomUUID(),
          images: data.images ?? [],
          kind: data.kind ?? null,
          showInCv: data.showInCv,
          startDate: data.startDate ?? null,
          tags: data.tags ?? [],
          title: data.title,
          url: data.url ?? null,
        }),
        callbacks.onAddProjectSuccess,
        "dashboard.project.add",
      ),
    [callbacks.onAddProjectSuccess, document, persist],
  );

  const updateProject = useCallback(
    ({ id, data }: { id: string; data: ProjectPayload }) =>
      persist(
        updateProjectInDocument(document, id, {
          description: data.description ?? null,
          endDate: data.endDate ?? null,
          images: data.images ?? [],
          kind: data.kind ?? null,
          showInCv: data.showInCv,
          startDate: data.startDate ?? null,
          tags: data.tags ?? [],
          title: data.title,
          url: data.url ?? null,
        }),
        () => callbacks.onUpdateProjectSuccess?.(id),
        "dashboard.project.update",
      ),
    [callbacks, document, persist],
  );

  const reorder = useCallback(
    (
      section: "papers" | "certifications" | "educations" | "positions" | "projects",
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
    (data: ProfileImportData) =>
      persist(
        mergeProfileImportIntoDocument(document, data),
        callbacks.onImportProfileDataSuccess,
        "dashboard.profile_data.import",
      ),
    [callbacks.onImportProfileDataSuccess, document, persist],
  );

  const publish = useCallback(
    async (nextPublicUrlEnabled: boolean, expectedPublication = publicationRef.current) => {
      if (savingRef.current || publicationBusyRef.current) return false;
      const documentEpoch = documentEpochRef.current;
      const initialRevision = revisionRef.current;
      if (initialRevision === 0) {
        const saved = await persist(documentRef.current);
        if (
          !saved.draftSaved ||
          documentEpoch !== documentEpochRef.current ||
          revisionRef.current !== initialRevision + 1
        )
          return false;
      }
      return publishDocument({
        documentEpoch,
        expectedRevision: revisionRef.current,
        expectedPublication,
        publicUrlEnabled: nextPublicUrlEnabled,
        onSuccess: () => {
          trackMutation("dashboard.publication.publish");
          callbacks.onPublishSuccess?.(nextPublicUrlEnabled);
        },
      });
    },
    [callbacks, persist, publishDocument],
  );

  const retryPublication = useCallback(() => {
    if (savingRef.current) return Promise.resolve(false);
    return publishDocument({
      ...(pendingPublicationRef.current ?? { expectedPublication: publicationRef.current }),
      documentEpoch: documentEpochRef.current,
      expectedRevision: revisionRef.current,
    });
  }, [publishDocument]);

  const acceptServerDocument = useCallback(
    (saved: { readonly payload: string; readonly revision: number }) => {
      if (saved.revision <= revisionRef.current) return;
      const nextDocument = parseCvDocument(JSON.parse(saved.payload));
      documentEpochRef.current += 1;
      pendingPublicationRef.current = null;
      revisionRef.current = saved.revision;
      setCurrentRevision(saved.revision);
      documentRef.current = nextDocument;
      setDocument(nextDocument);
      setFetchError(null);
      publicationNeedsReview.current = published;
      setPublicationError(published ? m.dashboard_publication_pending() : null);
    },
    [published, setDocument],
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
              publicationRef.current = null;
              pendingPublicationRef.current = null;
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

  const requestDeletePosition = useCallback((id: string) => {
    setPendingDelete({ id, type: "position" });
  }, []);

  const requestDeleteProject = useCallback((id: string) => {
    setPendingDelete({ id, type: "project" });
  }, []);

  const requestDeleteEducation = useCallback((id: string) => {
    setPendingDelete({ id, type: "education" });
  }, []);

  const requestDeleteCertification = useCallback((id: string) => {
    setPendingDelete({ id, type: "certification" });
  }, []);

  const requestDeletePaper = useCallback((id: string) => {
    setPendingDelete({ id, type: "paper" });
  }, []);

  const cancelDelete = useCallback(() => setPendingDelete(null), []);

  const confirmDelete = useCallback(() => {
    if (!pendingDelete) {
      return;
    }
    const { id, type } = pendingDelete;
    setPendingDelete(null);
    const deletion = match(type)
      .with(
        "certification",
        () =>
          [
            deleteCertificationFromDocument(document, id),
            callbacks.onDeleteCertificationSuccess,
            "dashboard.certification.delete",
          ] as const,
      )
      .with(
        "paper",
        () =>
          [
            deletePaperFromDocument(document, id),
            callbacks.onDeletePaperSuccess,
            "dashboard.paper.delete",
          ] as const,
      )
      .with(
        "education",
        () =>
          [
            deleteEducationFromDocument(document, id),
            callbacks.onDeleteEducationSuccess,
            "dashboard.education.delete",
          ] as const,
      )
      .with(
        "position",
        () =>
          [
            deletePositionFromDocument(document, id),
            callbacks.onDeletePositionSuccess,
            "dashboard.experience.delete",
          ] as const,
      )
      .with(
        "project",
        () =>
          [
            deleteProjectFromDocument(document, id),
            callbacks.onDeleteProjectSuccess,
            "dashboard.project.delete",
          ] as const,
      )
      .exhaustive();
    const images = match(type)
      .with("position", () => document.positions.find((item) => item.id === id)?.images ?? [])
      .with("project", () => document.projects.find((item) => item.id === id)?.images ?? [])
      .otherwise(() => []);
    void persist(
      deletion[0],
      () => {
        deletion[1]?.();
        void Promise.allSettled(images.map((image) => removeCvImage(image.id)));
      },
      deletion[2],
    );
  }, [callbacks, document, pendingDelete, persist]);

  return {
    acceptServerDocument,
    addCertification,
    addPaper,
    addEducation,
    addPosition,
    addProject,
    cancelDelete,
    confirmDelete,
    currentRevision,
    fetchError,
    importProfileData,
    pendingDelete,
    publicationError,
    publishing,
    publish,
    reorder,
    retryPublication,
    requestDeleteCertification,
    requestDeletePaper,
    requestDeleteEducation,
    requestDeletePosition,
    requestDeleteProject,
    saveProfile,
    setAppearance,
    setExperienceTimelineVisibility,
    unpublish,
    updateCertification,
    updatePaper,
    updateEducation,
    updatePosition,
    updateProject,
  };
}
