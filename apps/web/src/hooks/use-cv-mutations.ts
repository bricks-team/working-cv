import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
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
  SkillGroupData,
} from "~/lib/types";
import {
  addCertificationToDocument,
  addEducationToDocument,
  addPositionToDocument,
  addProjectToDocument,
  addSkillGroupToDocument,
  deleteCertificationFromDocument,
  deleteEducationFromDocument,
  deletePositionFromDocument,
  deleteProjectFromDocument,
  deleteSkillGroupFromDocument,
  reorderCvDocument,
  serializePublicCv,
  updateCertificationInDocument,
  updateEducationInDocument,
  updatePositionInDocument,
  updateProfileInDocument,
  updateProjectInDocument,
  updateSkillGroupInDocument,
} from "~/lib/cv-document-store";
import type { CvDocument } from "~/lib/cv-document";
import { m } from "~/paraglide/messages";
import { trackMutation } from "~/lib/telemetry";
import { mergeProfileImportIntoDocument, type ProfileImportData } from "~/lib/profile-import";
import { removeCvImage } from "~/lib/browser-api/client";

type ProfilePayload = ProfileData;
type CertificationPayload = Omit<CertificationData, "id">;
type EducationPayload = Omit<EducationData, "id">;
type PositionPayload = Omit<PositionData, "id">;
type ProjectPayload = Omit<ProjectData, "id">;
type SkillGroupPayload = Omit<SkillGroupData, "id">;

interface CvMutationCallbacks {
  onAddCertificationSuccess?: () => void;
  onAddEducationSuccess?: () => void;
  onAddPositionSuccess?: () => void;
  onAddProjectSuccess?: () => void;
  onAddSkillGroupSuccess?: () => void;
  onDeleteCertificationSuccess?: () => void;
  onDeleteEducationSuccess?: () => void;
  onDeletePositionSuccess?: () => void;
  onDeleteProjectSuccess?: () => void;
  onDeleteSkillGroupSuccess?: () => void;
  onImportProfileDataSuccess?: () => void;
  onSaveProfileSuccess?: () => void;
  onSetExperienceTimelineVisibilityError?: () => void;
  onSetExperienceTimelineVisibilitySuccess?: (visible: boolean) => void;
  onUpdateCertificationSuccess?: (id: string) => void;
  onUpdateEducationSuccess?: (id: string) => void;
  onUpdatePositionSuccess?: (id: string) => void;
  onUpdateProjectSuccess?: (id: string) => void;
  onUpdateSkillGroupSuccess?: (id: string) => void;
  onPublishSuccess?: (publicUrlEnabled: boolean) => void;
  onPublicationError?: (message: string) => void;
  onUnpublishSuccess?: () => void;
}

interface UseCvMutationsOptions {
  callbacks?: CvMutationCallbacks;
  document: CvDocument;
  published: boolean;
  setDocument: Dispatch<SetStateAction<CvDocument>>;
}

export function useCvMutations({
  callbacks = {},
  document,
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
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    type: "certification" | "education" | "position" | "project" | "skillGroup";
  } | null>(null);

  const publishDocument = useCallback(
    (nextDocument: CvDocument, onSuccess?: () => void, publicUrlEnabled?: boolean) =>
      new Promise<boolean>((resolve) => {
        commitPublish({
          variables: {
            input: {
              displayName: nextDocument.profile?.displayName ?? null,
              headline: nextDocument.profile?.headline ?? null,
              location: nextDocument.profile?.location ?? null,
              payload: serializePublicCv(nextDocument),
              // Left out on a routine save so the stored visibility is not overwritten.
              publicUrlEnabled: publicUrlEnabled ?? null,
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
    (nextDocument: CvDocument, onSuccess?: () => void, eventName?: string, onError?: () => void) =>
      new Promise<boolean>((resolve) => {
        commitSave({
          variables: { input: { payload: JSON.stringify(nextDocument), version: 1 } },
          onCompleted: (_, errors) => {
            if (errors?.length) {
              if (onError) onError();
              else setFetchError(m.dashboard_errors_save_failed());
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
            if (onError) onError();
            else setFetchError(m.dashboard_errors_save_failed());
            resolve(false);
          },
        });
      }),
    [commitSave, publishDocument, published, setDocument],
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

  const addSkillGroup = useCallback(
    (data: SkillGroupPayload) =>
      persist(
        addSkillGroupToDocument(document, {
          id: crypto.randomUUID(),
          name: data.name,
          showInCv: data.showInCv,
          skills: data.skills,
        }),
        callbacks.onAddSkillGroupSuccess,
        "dashboard.skill_group.add",
      ),
    [callbacks.onAddSkillGroupSuccess, document, persist],
  );

  const updateSkillGroup = useCallback(
    ({ id, data }: { id: string; data: SkillGroupPayload }) =>
      persist(
        updateSkillGroupInDocument(document, id, {
          name: data.name,
          showInCv: data.showInCv,
          skills: data.skills,
        }),
        () => callbacks.onUpdateSkillGroupSuccess?.(id),
        "dashboard.skill_group.update",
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
    (
      section: "certifications" | "educations" | "positions" | "projects" | "skills",
      order: string[],
    ) =>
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
    (publicUrlEnabled: boolean) =>
      publishDocument(
        document,
        () => {
          trackMutation("dashboard.publication.publish");
          callbacks.onPublishSuccess?.(publicUrlEnabled);
        },
        publicUrlEnabled,
      ),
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

  const requestDeleteSkillGroup = useCallback((id: string) => {
    setPendingDelete({ id, type: "skillGroup" });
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
      .with(
        "skillGroup",
        () =>
          [
            deleteSkillGroupFromDocument(document, id),
            callbacks.onDeleteSkillGroupSuccess,
            "dashboard.skill_group.delete",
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
    requestDeleteSkillGroup,
    saveProfile,
    setExperienceTimelineVisibility,
    unpublish,
    updateCertification,
    updateEducation,
    updatePosition,
    updateProject,
    updateSkillGroup,
    addSkillGroup,
  };
}
