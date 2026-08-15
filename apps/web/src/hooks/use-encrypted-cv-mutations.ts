import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { useMutation } from "react-relay";
import { match } from "ts-pattern";
import PublishMutation from "~/__generated__/useEncryptedCvMutationsPublishMutation.graphql";
import SaveMutation from "~/__generated__/useEncryptedCvMutationsSaveMutation.graphql";
import UnpublishMutation from "~/__generated__/useEncryptedCvMutationsUnpublishMutation.graphql";
import type { useEncryptedCvMutationsPublishMutation } from "~/__generated__/useEncryptedCvMutationsPublishMutation.graphql";
import type { useEncryptedCvMutationsSaveMutation } from "~/__generated__/useEncryptedCvMutationsSaveMutation.graphql";
import type { useEncryptedCvMutationsUnpublishMutation } from "~/__generated__/useEncryptedCvMutationsUnpublishMutation.graphql";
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
  serializePublicCv,
  updateCertificationInDocument,
  updateEducationInDocument,
  updatePositionInDocument,
  updateProfileInDocument,
  updateProjectInDocument,
} from "~/lib/crypto/cv-document-store";
import {
  encryptDocument,
  type CvDocument,
  type EncryptedDocumentEnvelope,
} from "~/lib/crypto/cv-document";
import { m } from "~/paraglide/messages";
import { trackMutation } from "~/lib/telemetry";
import { mergeProfileImportIntoDocument, type ProfileImportData } from "~/lib/profile-import";

type ProfilePayload = ProfileData;
type CertificationPayload = Omit<CertificationData, "id">;
type EducationPayload = Omit<EducationData, "id">;
type PositionPayload = Omit<PositionData, "id">;
type ProjectPayload = Omit<ProjectData, "id">;

type StoredEnvelope = EncryptedDocumentEnvelope;

interface EncryptedCvMutationCallbacks {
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
  onUpdateCertificationSuccess?: (id: string) => void;
  onUpdateEducationSuccess?: (id: string) => void;
  onUpdatePositionSuccess?: (id: string) => void;
  onUpdateProjectSuccess?: (id: string) => void;
  onPublishSuccess?: () => void;
  onPublicationError?: (message: string) => void;
  onUnpublishSuccess?: () => void;
}

interface UseEncryptedCvMutationsOptions {
  callbacks?: EncryptedCvMutationCallbacks;
  document: CvDocument;
  documentKey: CryptoKey;
  ownerId: string;
  published: boolean;
  setDocument: Dispatch<SetStateAction<CvDocument>>;
}

const saveInput = (envelope: StoredEnvelope) => ({
  algorithm: envelope.algorithm,
  ciphertext: envelope.ciphertext,
  nonce: envelope.nonce,
  schemaVersion: envelope.schemaVersion,
  version: envelope.version,
});

export function useEncryptedCvMutations({
  callbacks = {},
  document,
  documentKey,
  ownerId,
  published,
  setDocument,
}: UseEncryptedCvMutationsOptions) {
  const { onPublicationError } = callbacks;
  const [commitSave] = useMutation<useEncryptedCvMutationsSaveMutation>(SaveMutation);
  const [commitPublish] = useMutation<useEncryptedCvMutationsPublishMutation>(PublishMutation);
  const [commitUnpublish] =
    useMutation<useEncryptedCvMutationsUnpublishMutation>(UnpublishMutation);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    type: "certification" | "education" | "position" | "project";
  } | null>(null);

  const publishDocument = useCallback(
    (nextDocument: CvDocument, onSuccess?: () => void) =>
      new Promise<boolean>((resolve) => {
        commitPublish({
          variables: {
            input: {
              displayName: nextDocument.profile?.displayName ?? null,
              headline: nextDocument.profile?.headline ?? null,
              location: nextDocument.profile?.location ?? null,
              payload: serializePublicCv(nextDocument),
              version: 1,
            },
          },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              onPublicationError?.(m.dashboard_errors_publish_failed());
              resolve(false);
              return;
            }
            setFetchError(null);
            onSuccess?.();
            resolve(true);
          },
          onError: () => {
            onPublicationError?.(m.dashboard_errors_publish_failed());
            resolve(false);
          },
        });
      }),
    [commitPublish, onPublicationError],
  );

  const persist = useCallback(
    (nextDocument: CvDocument, onSuccess?: () => void, eventName?: string) =>
      new Promise<boolean>((resolve) => {
        void encryptDocument(nextDocument, documentKey, ownerId)
          .then((encrypted) => {
            const nextEnvelope: StoredEnvelope = encrypted;
            commitSave({
              variables: { input: saveInput(nextEnvelope) },
              onCompleted: (_, errors) => {
                if (errors?.length) {
                  setFetchError(m.dashboard_errors_save_failed());
                  resolve(false);
                } else {
                  setDocument(nextDocument);
                  void (published ? publishDocument(nextDocument) : Promise.resolve(true)).then(
                    (snapshotSaved) => {
                      if (!snapshotSaved) {
                        resolve(false);
                        return;
                      }
                      setFetchError(null);
                      if (eventName) trackMutation(eventName);
                      onSuccess?.();
                      resolve(true);
                    },
                  );
                }
              },
              onError: () => {
                setFetchError(m.dashboard_errors_save_failed());
                resolve(false);
              },
            });
          })
          .catch(() => {
            setFetchError(m.dashboard_errors_save_failed());
            resolve(false);
          });
      }),
    [commitSave, documentKey, ownerId, publishDocument, published, setDocument],
  );

  const saveProfile = useCallback(
    (data: ProfilePayload) =>
      persist(
        updateProfileInDocument(document, {
          bio: data.bio ?? null,
          displayName: data.displayName ?? null,
          headline: data.headline ?? null,
          links: data.links ?? [],
          location: data.location ?? null,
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
        callbacks.onSaveProfileSuccess,
        "dashboard.experience_timeline.visibility",
      ),
    [callbacks.onSaveProfileSuccess, document, persist],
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
      void persist(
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
    () =>
      publishDocument(document, () => {
        trackMutation("dashboard.publication.publish");
        callbacks.onPublishSuccess?.();
      }),
    [callbacks, document, publishDocument],
  );

  const unpublish = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        commitUnpublish({
          variables: {},
          onCompleted: (_, errors) => {
            if (errors?.length) {
              callbacks.onPublicationError?.(m.dashboard_errors_unpublish_failed());
              resolve(false);
            } else {
              setFetchError(null);
              trackMutation("dashboard.publication.unpublish");
              callbacks.onUnpublishSuccess?.();
              resolve(true);
            }
          },
          onError: () => {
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
    void persist(deletion[0], deletion[1], deletion[2]);
  }, [callbacks, document, pendingDelete, persist]);

  return {
    addCertification,
    addEducation,
    addPosition,
    addProject,
    cancelDelete,
    confirmDelete,
    fetchError,
    importProfileData,
    pendingDelete,
    publish,
    reorder,
    requestDeleteCertification,
    requestDeleteEducation,
    requestDeletePosition,
    requestDeleteProject,
    saveProfile,
    setExperienceTimelineVisibility,
    unpublish,
    updateCertification,
    updateEducation,
    updatePosition,
    updateProject,
  };
}
