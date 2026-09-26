import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useMutation } from "react-relay";
import { match } from "ts-pattern";
import PublishMutation from "~/__generated__/useCvMutationsPublishMutation.graphql";
import SaveMutation from "~/__generated__/useCvMutationsSaveMutation.graphql";
import UnpublishMutation from "~/__generated__/useCvMutationsUnpublishMutation.graphql";
import type { useCvMutationsPublishMutation } from "~/__generated__/useCvMutationsPublishMutation.graphql";
import type { useCvMutationsSaveMutation } from "~/__generated__/useCvMutationsSaveMutation.graphql";
import type { useCvMutationsUnpublishMutation } from "~/__generated__/useCvMutationsUnpublishMutation.graphql";
import type {
  CertificationData,
  EducationData,
  PositionData,
  ProfileData,
  ProjectData,
} from "~/lib/types";
import {
  addCertificationToDocument,
  addEducationToDocument,
  addPositionToDocument,
  addProjectToDocument,
  deleteCertificationFromDocument,
  deleteEducationFromDocument,
  deletePositionFromDocument,
  deleteProjectFromDocument,
  reorderCvDocument,
  updateAppearanceInDocument,
  updateCertificationInDocument,
  updateEducationInDocument,
  updatePositionInDocument,
  updateProfileInDocument,
  updateProjectInDocument,
} from "~/lib/cv-document-store";
import { parseCvDocument, type CvDocument } from "~/lib/cv-document";
import type { CvAppearance } from "~/lib/cv-appearance";
import { m } from "~/paraglide/messages";
import { trackMutation } from "~/lib/telemetry";
import { mergeProfileImportIntoDocument, type ProfileImportData } from "~/lib/profile-import";
import { removeCvImage } from "~/lib/browser-api/client";

type ProfilePayload = ProfileData;
type CertificationPayload = Omit<CertificationData, "id">;
type EducationPayload = Omit<EducationData, "id">;
type PositionPayload = Omit<PositionData, "id">;
type ProjectPayload = Omit<ProjectData, "id">;

interface CvMutationCallbacks {
  onAddCertificationSuccess?: () => void;
  onAddEducationSuccess?: () => void;
  onAddPositionSuccess?: () => void;
  onAddProjectSuccess?: () => void;
  onDeleteCertificationSuccess?: () => void;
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
  setDocument: Dispatch<SetStateAction<CvDocument>>;
}

export interface CvSaveResult {
  readonly draftSaved: boolean;
  readonly publicationSynced: boolean;
  readonly error?: string;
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
  setDocument,
}: UseCvMutationsOptions) {
  const {
    onPublicationError,
    onSetExperienceTimelineVisibilityError,
    onSetExperienceTimelineVisibilitySuccess,
  } = callbacks;
  const [commitSave] = useMutation<useCvMutationsSaveMutation>(SaveMutation);
  const [commitPublish] = useMutation<useCvMutationsPublishMutation>(PublishMutation);
  const [commitUnpublish] = useMutation<useCvMutationsUnpublishMutation>(UnpublishMutation);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [publicationError, setPublicationError] = useState<string | null>(
    published && publishedRevision < documentRevision ? m.dashboard_publication_pending() : null,
  );
  const [publishing, setPublishing] = useState(false);
  const revisionRef = useRef(documentRevision);
  const [currentRevision, setCurrentRevision] = useState(documentRevision);
  const documentRef = useRef(document);
  const savingRef = useRef(false);
  const publicationBusyRef = useRef(false);
  const publicationNeedsReview = useRef(published && publishedRevision < documentRevision);
  const pendingVisibilityRef = useRef<boolean | undefined>(undefined);
  const pendingSuccessRef = useRef<(() => void) | undefined>(undefined);
  documentRef.current = document;
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    type: "certification" | "education" | "position" | "project";
  } | null>(null);

  const publishDocument = useCallback(
    (onSuccess?: () => void, publicUrlEnabled?: boolean) =>
      new Promise<boolean>((resolve) => {
        if (publicationBusyRef.current) {
          resolve(false);
          return;
        }
        publicationBusyRef.current = true;
        setPublishing(true);
        pendingVisibilityRef.current = publicUrlEnabled;
        pendingSuccessRef.current = onSuccess;
        const finish = (succeeded: boolean) => {
          publicationBusyRef.current = false;
          setPublishing(false);
          setPublicationError(succeeded ? null : m.dashboard_publication_pending());
          if (succeeded) {
            publicationNeedsReview.current = false;
            pendingVisibilityRef.current = undefined;
            pendingSuccessRef.current = undefined;
          }
          resolve(succeeded);
        };
        commitPublish({
          variables: {
            input: {
              expectedRevision: revisionRef.current,
              publicUrlEnabled: publicUrlEnabled ?? null,
            },
          },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              onPublicationError?.(m.dashboard_errors_publish_failed());
              finish(false);
              return;
            }
            onSuccess?.();
            finish(true);
          },
          onError: () => {
            onPublicationError?.(m.dashboard_errors_publish_failed());
            finish(false);
          },
        });
      }),
    [commitPublish, onPublicationError],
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
        savingRef.current = true;
        setFetchError(null);
        const fail = (conflict = false) => {
          savingRef.current = false;
          const error = conflict ? m.dashboard_save_conflict() : m.dashboard_errors_save_failed();
          if (onError) onError();
          else setFetchError(error);
          resolve({ draftSaved: false, publicationSynced: false, error });
        };
        commitSave({
          variables: {
            input: {
              expectedRevision: revisionRef.current,
              payload: JSON.stringify(nextDocument),
              version: 1,
            },
          },
          onCompleted: (response, errors) => {
            const revision = response.saveDocument?.document?.revision;
            if (errors?.length || revision == null) {
              fail(errors?.some(isConflict));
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
                setFetchError(null);
                if (eventName) trackMutation(eventName);
                onSuccess?.();
                resolve({ draftSaved: true, publicationSynced: snapshotSaved });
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
    (section: "certifications" | "educations" | "positions" | "projects", order: string[]) =>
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
    async (publicUrlEnabled: boolean) => {
      if (savingRef.current || publicationBusyRef.current) return false;
      if (revisionRef.current === 0) {
        const saved = await persist(documentRef.current);
        if (!saved.draftSaved) return false;
      }
      return publishDocument(() => {
        trackMutation("dashboard.publication.publish");
        callbacks.onPublishSuccess?.(publicUrlEnabled);
      }, publicUrlEnabled);
    },
    [callbacks, persist, publishDocument],
  );

  const retryPublication = useCallback(() => {
    if (savingRef.current) return Promise.resolve(false);
    return publishDocument(pendingSuccessRef.current, pendingVisibilityRef.current);
  }, [publishDocument]);

  const acceptServerDocument = useCallback(
    (saved: { readonly payload: string; readonly revision: number }) => {
      if (saved.revision <= revisionRef.current) return;
      const nextDocument = parseCvDocument(JSON.parse(saved.payload));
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
    requestDeleteEducation,
    requestDeletePosition,
    requestDeleteProject,
    saveProfile,
    setAppearance,
    setExperienceTimelineVisibility,
    unpublish,
    updateCertification,
    updateEducation,
    updatePosition,
    updateProject,
  };
}
